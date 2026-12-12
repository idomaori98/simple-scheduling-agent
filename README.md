# סוכן פשוט לקביעת תורים 🗓️

סוכן AI קטן שרץ בטרמינל ומנהל תורים. כותבים לו בשפה חופשית, למשל "קבע לי תור למחר ב-6 בבוקר", והוא מחליט לבד אילו פעולות להריץ (לבדוק זמינות, לקבוע, למחוק) ובאיזה סדר, עד שהבקשה הושלמה.

המודל: **Gemma 4 31B** (`gemma-4-31b-it`) דרך ה-API של Google.

הפרויקט מבוסס על התרגיל [JonaCodes/simple-scheduling-agent](https://github.com/JonaCodes/simple-scheduling-agent) מקורס AI for Devs. הוראות התרגיל המקוריות נמצאות ב-[ASSIGNMENT.md](ASSIGNMENT.md).

---

## איך מריצים

**צריך:** [Node.js](https://nodejs.org/) גרסה 18 ומעלה, ומפתח API של Google.

**1. הורדת הפרויקט והתקנת הספריות**
```bash
git clone https://github.com/idomaori98/simple-scheduling-agent.git
cd simple-scheduling-agent
npm install
```

**2. הגדרת מפתח ה-API**
- יוצרים מפתח ב-[Google AI Studio](https://aistudio.google.com/apikey).
- מעתיקים את קובץ הדוגמה:
  ```bash
  cp .env.example .env
  ```
- פותחים את `.env` ומדביקים את המפתח אחרי `GEMINI_API_KEY=`.

הקובץ `.env` מוחרג מ-git, כך שהמפתח לא יעלה ל-GitHub.

**3. הרצה**
```bash
node agent.js
```
(או `npm run dev`). כדי לצאת לוחצים `Ctrl+C`.

### דוגמה לשיחה
```
You: schedule an appointment for tomorrow at 6am
  🔧 Checking availability for date: 2026-12-13 06:00
  🔧 Scheduling appointment for date: 2026-12-13 06:00
Gemma: Your appointment for tomorrow, December 13th, at 6:00 AM has been successfully scheduled.

You: actually, move it to 9:45 in the evening
  🔧 Deleting appointment for date: 2026-12-13 06:00
  🔧 Checking availability for date: 2026-12-13 21:45
  🔧 Scheduling appointment for date: 2026-12-13 21:45
Gemma: I've moved your appointment. It's now scheduled for tomorrow, December 13th, at 9:45 PM.
```

---

## איך זה עובד (בגדול)

| שלב | היכולת | המנגנון |
|---|---|---|
| 1. לולאת זיכרון | זוכר את השיחה | המודל לא זוכר כלום בעצמו, אז בכל פנייה שולחים לו את כל השיחה מההתחלה |
| 2. כלים | יודע לבקש פעולה | הוראות המערכת מתארות לו 3 כלים, והוא עונה בפורמט קבוע: "לענות למשתמש" או "להריץ כלי". **הקוד שלנו** מריץ את הכלי בפועל |
| 3. סוכן מלא | פועל לבד עד שהמשימה גמורה | לולאה פנימית: תוצאת כל כלי חוזרת לזיכרון, והמודל מחליט על הצעד הבא. רק כשהוא עונה למשתמש חוזר התור אליך |

**תוספות מעבר לתרגיל:**
- **ניסיון חוזר אוטומטי:** כש-Google עונים "עומס על המודל", הקוד מחכה ומנסה שוב, עד 5 פעמים.
- **רשת ביטחון:** מקסימום 10 צעדים לבקשה, כדי שהסוכן לא ירוץ לנצח.
- **צבעים בטרמינל** (עם `chalk`): תכלת אתה, ירוק Gemma, אפור הכלים, צהוב ניסיון חוזר.

### הקבצים
- `agent.js`: הסוכן עצמו. הכלים, הוראות המערכת והלולאות.
- `llmService.js`: "שליח הדואר" אל המודל. שולח את השיחה ומפענח את התשובה (JSON).
- `cli-io.js`: קבלת קלט מהמשתמש בטרמינל.

> הכלים בתרגיל מדומים: הם רק מדפיסים הודעה, ותמיד מחזירים "פנוי" ו"הצליח".

---

## ההוראות שנתתי ל-Claude Code

הפרויקט נבנה בעזרת Claude Code, עם ההנחיות האלה:

> https://github.com/JonaCodes/simple-scheduling-agent/tree/main
>
> יש פה לינק שמסביר מה לעשות.
> חשוב שתעשה שלב שלב וכל פעם תשאל אותי לפני שאתה מתקדם לדבר הבא.
> חשוב שתסביר לי את המטרה של כל דבר שאתה עושה. פחות הדברים הטכניים יותר בגדול ומה כל דבר עושה. כדי שאדע איך דברים קורים פחות או יותר לא לגמרי ברמה הטכנית והסינטקס.
> יש להשתמש במודל Gemma 4 31B
