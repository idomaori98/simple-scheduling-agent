import { askGeminiWithMessages } from './llmService.js';
import { getUserInput } from './cli-io.js';
import chalk from 'chalk';

// --- Tools: plain functions the model can ask us to run ---
const checkAvailability = (date) => {
    console.log(chalk.gray(`  🔧 Checking availability for date: ${date}`));
    return { available: true }
}

const scheduleAppointment = (date) => {
    console.log(chalk.gray(`  🔧 Scheduling appointment for date: ${date}`));
    return { success: true }
}

const deleteAppointment = (date) => {
    console.log(chalk.gray(`  🔧 Deleting appointment for date: ${date}`));
    return { success: true }
}

// Look up a tool by the name the model gives us.
const TOOLS = { checkAvailability, scheduleAppointment, deleteAppointment };

// System instruction: tells the model who it is, what tools exist, and the two allowed answer shapes.
const SYSTEM_PROMPT = `You are a scheduling assistant.
Current date and time: ${new Date().toString()}

You have these tools:
- checkAvailability(date): check whether a time slot is free
- scheduleAppointment(date): book an appointment
- deleteAppointment(date): cancel an appointment

On every turn, respond with valid JSON in exactly ONE of these two shapes:
1. To reply to the user:   {"action": "answerUser", "message": "<your reply>"}
2. To use a tool:          {"action": "runTool", "tool": "<tool name>", "date": "<YYYY-MM-DD HH:mm>"}

Use a tool whenever the user's request needs one. Convert relative dates (like "tomorrow") into a real date.
Use only one tool per turn. After each tool call you will receive a "TOOL RESULT" message; use it to decide the next step.
Before scheduling, check availability. To move an appointment: delete the old one, check the new time, then schedule it.
When the whole request is done (or cannot be done), answer the user with "answerUser".`;

// Safety net: stop the agent from looping forever if the model never finishes.
const MAX_STEPS = 10;

async function main() {
    // The agent's memory: the whole conversation so far, sent to the model on every turn.
    const memory = [{ role: 'model', parts: [{ text: SYSTEM_PROMPT }] }];

    // Outer loop: one round per user message.
    while (true) {
        const userInput = await getUserInput(chalk.cyan.bold('You: '));
        memory.push({ role: 'user', parts: [{ text: userInput }] });

        // Inner loop: the agent works on its own until it answers the user.
        for (let step = 0; step < MAX_STEPS; step++) {
            const response = await askGeminiWithMessages(memory);
            memory.push({ role: 'model', parts: [{ text: JSON.stringify(response) }] });

            if (response.action !== 'runTool') {
                console.log(chalk.green.bold('Gemma:'), chalk.green(response.message) + '\n');
                break; // done: back to the user
            }

            const tool = TOOLS[response.tool];
            const result = tool
                ? tool(response.date)
                : { error: `Unknown tool: ${response.tool}` };

            // Feed the tool's result back so the model can decide the next step.
            memory.push({
                role: 'user',
                parts: [{ text: `TOOL RESULT (${response.tool}): ${JSON.stringify(result)}` }],
            });
        }
    }
}

main();
