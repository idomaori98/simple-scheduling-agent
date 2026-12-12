import { GoogleGenAI } from '@google/genai';
import JSON5 from 'json5';
import dotenv from 'dotenv';
import chalk from 'chalk';

dotenv.config({ quiet: true });

const gemini = new GoogleGenAI({});

// Example usage:
/*
    const llmResponse = await askGeminiWithMessages([
        {
            role: 'user',
            parts: [{ text: 'What is your name? Respond in valid JSON: {"name": "John Doe"}' }],
        },
    ]);

    console.log(`My name is ${llmResponse.name}`);
*/

// Retry when the model is temporarily overloaded (503) or rate-limited (429), waiting longer each time.
const MAX_RETRIES = 5;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const generateWithRetry = async (request) => {
    for (let attempt = 1; ; attempt++) {
        try {
            return await gemini.models.generateContent(request);
        } catch (error) {
            const isTemporary = error?.status === 503 || error?.status === 429;
            if (!isTemporary || attempt > MAX_RETRIES) throw error;

            const waitSeconds = 2 ** attempt; // 2, 4, 8, 16, 32
            console.log(chalk.yellow(`  ⏳ Model busy, retrying in ${waitSeconds}s... (attempt ${attempt}/${MAX_RETRIES})`));
            await sleep(waitSeconds * 1000);
        }
    }
};

export const askGeminiWithMessages = async (messages) => {
    // The existing agents store their system instruction as the first model turn.
    const hasSystemInstruction = messages[0]?.role === 'model';
    const contents = hasSystemInstruction ? messages.slice(1) : messages;
    const systemInstruction = hasSystemInstruction
        ? { parts: messages[0].parts }
        : undefined;

    try {
        const result = await generateWithRetry({
            model: 'gemma-4-31b-it',
            contents,
            config: {
                systemInstruction,
            },
        });

        const response = result.text;
        if (!response) return {};

        const parsedResponse = parseJSONFromString(response, 'object');
        return parsedResponse
    } catch (error) {
        console.error(chalk.red('Error generating content with LLM:'), error);
        throw error;
    }
};


export const parseJSONFromString = (
    result,
    expectedType, //array or object
) => {
    const [startChar, endChar] = expectedType === 'object' ? ['{', '}'] : ['[', ']'];

    const start = result.indexOf(startChar);
    const end = result.lastIndexOf(endChar);

    if (start === -1 || end === -1) {
        const stringifiedResult = JSON.stringify(result);

        console.error(`Bad JSON result
      \nresultStart:${stringifiedResult.slice(0, 500)}
      \nresultEnd: ${stringifiedResult.slice(stringifiedResult.length - 500)}
      `);

        throw new Error(`Unable to locate JSON (${expectedType})`);
    }

    return JSON5.parse(result.slice(start, end + 1));
};
