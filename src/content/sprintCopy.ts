// Copy for the "7 ימים לאמירנט" landing page (/ads). It is the page that paid traffic lands on,
// so it leads with a question the reader recognises, shows the offer early, and repeats the single action: join the cohort.

import {
  countWord,
  GROUP_CHAT_STEP,
  GROUP_SIZE_TEXT,
  PERSONAL_GUIDANCE_STEP,
  SEMINAR,
  SEMINAR_SESSIONS_TEXT,
  SUPPORT_TEXT,
} from "./facts";
import { getProduct } from "./pricingCopy";

const price = getProduct("course")!.priceIls;

export const sprintCopy = {
  eyebrow: "סמינר אמירנט · 7 ימים",
  // The h1 is a question; the middle part gets the pink marker
  headline: { before: "איך מגיעים לאמירנט ", marked: "בלי לנחש", after: " כל תשובה, ובלי להרגיש לבד?" },
  // Answers the headline: what the reader gets
  sub: "תגיעו ליום המבחן עם שיטה לכל סוג שאלה, ליווי אישי צמוד לאורך כל הדרך, ותקבלו תרגולים וסימולציות שבאמת יעזרו לכם להיות מוכנים לאמירנט.",
  cta: "אני רוצה להצטרף לסמינר",
  videoTitle: "סרטון: איך עובד סמינר 7 ימים לאמירנט",
  videoCaption: "שימו אוזניות: דקה וחצי שמסבירות על הסמינר.",

  painTitle: "מכירים את זה?",
  pain: [
    "חודשים של תרגול לבד, בלי שמישהו אומר לכם מה לתקן.",
    "המילים מסובכות, ארוכות ומפחידות אתכם.",
    "תשובה שנראית נכונה, אבל בפועל טעיתם. למה? אין לדעת.",
    "עוד מבחן תרגול, ועוד אותו ציון.",
    "שאלה שלא יודעים מאיפה להתחיל, והלחץ משתלט.",
  ],

  // What a live teacher adds over a practice kit; each line is a fact about this course
  whyTitle: "מה מקבלים ממורה צמוד",
  why: [
    { title: "מישהו רואה איפה אתם נתקעים", text: "בקבוצה קטנה אהד רואה את התשובות שלכם, מסביר איפה טעיתם ומתקן במקום. אפשר לשאול באמצע." },
    { title: "כל שאלה מוסברת", text: "מבינים למה התשובה נכונה, ומקבלים טריק אחד שקל לזכור." },
    { title: "הטעויות חוזרות אליכם", text: "האתר שומר כל שאלה שטעיתם בה ומחזיר אותה עד שעונים נכון." },
    { title: "קבוצה שמתרגלת יחד", text: "קבוצת וואטסאפ של המחזור, עם שאלות ותשובות לאורך השבוע." },
  ],

  whoTitle: "אני מכיר את זה",
  whoText:
    "גם אני עברתי את התסכול של אמירנט, ואת ההרגשה שהעתיד שלך תלוי בציון אחד. כמוני, גם הרבה אנשים שאני מכיר. לכן אני עוזר לאנשים כמוכם להתכונן טוב יותר, כדי שיהיה לכם פחות כאב ראש בתואר ויותר זמן פנוי.",
  whoCaption: "אהד טרבלסי | ציון 150 באמירנט (ציון מקסימלי)",

  howTitle: "איך השבוע בנוי",
  how: [
    { step: SEMINAR_SESSIONS_TEXT, text: `במהלך ${SEMINAR.days} ימים, בקבוצה קטנה. המורה מסביר שיטה לכל סוג שאלה, ואתם מתרגלים אותה איתו. כל מפגש מוקלט.` },
    PERSONAL_GUIDANCE_STEP,
    { step: "תרגול כל יום", text: "באתר, עם הסבר לכל שאלה וטריק לזכור. שאלה שטעיתם בה חוזרת עד שעונים נכון." },
    GROUP_CHAT_STEP,
    { step: "מבחן פתיחה ומבחן סיום", text: "שתי מדידות קצרות, כדי שתראו במספרים מה השתנה." },
  ],

  includedTitle: "מה כלול במחזור",
  included: [
    `${SEMINAR_SESSIONS_TEXT} בקבוצה קטנה, עם הקלטה לכל מפגש`,
    "תרגול יומי באתר, עם הסבר לכל שאלה",
    "קבוצת וואטסאפ עם המחזור",
    SUPPORT_TEXT,
    "גישה לכל התרגולים והסימולציות באתר",
    "״הטעויות שלי״: כל שאלה שטעיתם בה חוזרת עד שעונים נכון",
    "מבחן פתיחה ומבחן סיום, כדי למדוד את השיפור",
  ],

  leadTitle: "לא בטוחים שזה בשבילכם? אפשר פשוט לשאול",
  leadSub: "השאירו שם וטלפון ונחזור אליכם תוך 5 דקות, בלי התחייבות.",
  leadSent: "קיבלנו! אנחנו מתקשרים אליכם ב-5 הדקות הקרובות, כדאי להישאר זמינים.",

  // The three biggest doubts, most common first. The guarantee section above them answers the rest.
  objectionsTitle: "החששות הנפוצים, והתשובות הכנות",
  objections: [
    {
      q: "ניסיתי לבד ולא השתפרתי. למה עכשיו כן?",
      a: "כי לבד אף אחד לא אומר לכם למה טעיתם. בקבוצה אהד רואה את התשובות שלכם ומסביר כל טעות במקום, ובין המפגשים האתר מחזיר אתכם לכל שאלה שטעיתם בה עד שאתם עונים נכון.",
    },
    {
      q: "כמה זה עולה?",
      a: `${price} ₪, תשלום חד פעמי. בתוכם ${SEMINAR_SESSIONS_TEXT} בקבוצה של ${GROUP_SIZE_TEXT}, תרגול יומי עם הסבר לכל שאלה, וליווי של אהד בוואטסאפ ובטלפון עד יום המבחן.`,
    },
    {
      q: "אין לי זמן.",
      a: `הסמינר בנוי לאנשים עסוקים: ${countWord(SEMINAR.sessions, "f")} פגישות בשבוע, הקלטה לכל אחת, ותרגול באתר בין לבין.`,
    },
  ],

  // Real WhatsApp messages from students, shown under the objections
  proofTitle: "אל תקשיבו לנו, תקשיבו להם!",

  fitTitle: "למי זה מתאים",
  fitYes: "אתם רוצים מורה שמסביר לכל שאלה, ומוכנים לתרגל כל יום.",
  fitNoTitle: "פחות מתאים אם",
  fitNo:"אתם מחפשים פתרון שלא דורש תרגול.",

  title: "המבחן לא מחכה, אז למה אתם מחכים?",
};
