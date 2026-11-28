// The automatic WhatsApp messages: what exists, when each one goes out, and drafts for the ones to write.
// Read by /admin/messages. Nothing here is sent: the sending code lives in api/webhooks/cardcom.
// {{1}} is the person's name. WhatsApp only lets a business start a chat with a template Meta approved,
// so a new wording is a new template (usually approved within a day).

export type MessageEvent = {
  id: string;
  title: string;
  /** When it goes out */
  when: string;
  status: "live" | "unwired" | "none";
  /** The approved template today, if any */
  current?: { template: string; body: string; buttons?: string[] };
  /** Draft wordings to choose from; empty for a message that already has the right one */
  options: { label: string; body: string; buttons?: string[] }[];
};

export const STATUS_LABEL: Record<MessageEvent["status"], string> = {
  live: "נשלחת עכשיו",
  unwired: "תבנית קיימת, עוד לא מחוברת לאתר",
  none: "אין הודעה",
};

export const MEDIA_CHOICES = [
  { id: "none", label: "בלי מדיה" },
  { id: "image", label: "תמונה" },
  { id: "video", label: "סרטון" },
  { id: "document", label: "קובץ PDF" },
] as const;

export const MESSAGE_EVENTS: MessageEvent[] = [
  {
    id: "access-paid",
    title: "תשלום על גישה לאתר אושר",
    when: "מיד כשהתשלום מאושר (webhook של Cardcom). נשלחת פעם אחת.",
    status: "live",
    current: {
      template: "site_access_started_1126",
      body: "שלום {{1}}, הגישה שלך לתרגול העצמי באתר הופעלה. ניתן להתחיל לעבוד על תרגולים, סימולציות וחיזוק מיומנויות לקראת מבחן האמירנט. מומלץ להתחיל ממבחן אבחון או מתרגול קצר כדי לבנות תכנית למידה מסודרת.",
      buttons: ["הבנתי", "צריך עזרה"],
    },
    options: [
      {
        label: "הצעה א׳ (קצרה)",
        body: "היי {{1}}, התשלום התקבל והגישה לאתר פתוחה. הכי קל להתחיל ממבחן קצר, ומשם נראה מה לחזק. בהצלחה!",
        buttons: ["מתחיל", "צריך עזרה"],
      },
      {
        label: "הצעה ב׳ (עם הצעד הבא)",
        body: "היי {{1}}, תודה על ההצטרפות. הגישה לאתר פתוחה ללא הגבלת זמן. כדי להתחיל: היכנסו לאתר, עשו מבחן תרגול אחד, ובדקו בעמוד ״הטעויות שלי״ מה כדאי לחזור עליו. אם משהו לא ברור, אפשר להשיב כאן.",
        buttons: ["הבנתי", "צריך עזרה"],
      },
    ],
  },
  {
    id: "course-paid",
    title: "תשלום על הסמינר אושר",
    when: "מיד כשהתשלום מאושר. נשלחת פעם אחת. בחירת מחזור היא שלב נפרד (ראו ״נרשם למחזור״).",
    status: "live",
    current: {
      template: "seminar_registration_confirm_1126",
      body: "שלום {{1}}, ההרשמה שלך לסמינר ההכנה לאמירנט נקלטה. לפני תחילת הסמינר יישלחו אליך פרטי ההצטרפות, הנחיות לתרגול ומידע על מבחן הכניסה. מומלץ לוודא שיש לך סביבת למידה שקטה וחיבור אינטרנט יציב.",
      buttons: ["קיבלתי", "יש לי שאלה"],
    },
    options: [
      {
        label: "הצעה א׳ (חמה וקצרה)",
        body: "היי {{1}}, התשלום התקבל ואת/ה רשום/ה לסמינר. ממשיכים עכשיו לבחירת מחזור באתר, ובקרוב נשלח את כל הפרטים. אם יש שאלה, אפשר להשיב כאן.",
        buttons: ["קיבלתי", "יש לי שאלה"],
      },
      {
        label: "הצעה ב׳ (מה קורה עכשיו)",
        body: "שלום {{1}}, ההרשמה לסמינר נקלטה. מה הלאה: 1. בוחרים מחזור באזור האישי באתר. 2. לפני הפתיחה נשלחים קישור הזום וההנחיות. 3. השבוע כולל מפגשי זום, תרגול יומי ומבחן פתיחה וסיום. אפשר להשיב כאן בכל שאלה.",
        buttons: ["קיבלתי", "יש לי שאלה"],
      },
    ],
  },
  {
    id: "private-paid",
    title: "תשלום על שיעורים פרטיים אושר",
    when: "מיד כשהתשלום מאושר. אין לה הודעה היום.",
    status: "none",
    options: [
      {
        label: "הצעה א׳",
        body: "היי {{1}}, התשלום על השיעורים הפרטיים התקבל. אהד ייצור איתך קשר בוואטסאפ לתיאום השיעור הראשון.",
        buttons: ["תודה", "יש לי שאלה"],
      },
      {
        label: "הצעה ב׳ (עם הכנה)",
        body: "היי {{1}}, התשלום התקבל ואנחנו מתחילים. לפני השיעור הראשון כדאי לעשות מבחן תרגול אחד באתר, כדי שנתחיל ממה שבאמת צריך לחזק. אהד יחזור אליך בקרוב לתיאום מועד.",
        buttons: ["תודה", "יש לי שאלה"],
      },
    ],
  },
  {
    id: "extra-paid",
    title: "תשלום על honors או success אושר",
    when: "מיד כשהתשלום מאושר. שני המסלולים האלה פתוחים רק בקישור ישיר. אין להם הודעה היום.",
    status: "none",
    options: [
      {
        label: "הצעה א׳",
        body: "היי {{1}}, התשלום התקבל וההרשמה נקלטה. אהד ייצור איתך קשר בוואטסאפ לתיאום השיעור הראשון.",
        buttons: ["תודה", "יש לי שאלה"],
      },
    ],
  },
  {
    id: "webinar-paid",
    title: "כרטיס לוובינר נרכש",
    when: "מיד כשהתשלום מאושר. אין לו הודעה היום. מי שקנה בלי חשבון השאיר רק שם וטלפון בהזמנה.",
    status: "none",
    options: [
      {
        label: "הצעה א׳",
        body: "היי {{1}}, הכרטיס שלך לוובינר נקלט. קישור ההצטרפות ופרטי המועד נמצאים בעמוד הכרטיס שלך באתר, ונשלח תזכורת לפני שמתחילים.",
        buttons: ["קיבלתי", "יש לי שאלה"],
      },
    ],
  },
  {
    id: "cohort-enrolled",
    title: "נרשם למחזור",
    when: "כשבוחרים מחזור באזור האישי (api/cohorts/enroll). לא נשלחת היום, כי אין תבנית.",
    status: "none",
    options: [
      {
        label: "הצעה א׳",
        body: "היי {{1}}, נרשמת למחזור שמתחיל ב-{{2}}. נשלח אליך את קישור הזום והנחיות לפני הפתיחה.",
        buttons: ["קיבלתי", "יש לי שאלה"],
      },
      {
        label: "הצעה ב׳ (עם תזכורת)",
        body: "היי {{1}}, המקום שלך במחזור שמתחיל ב-{{2}} שמור. ביום לפני הפתיחה נשלח קישור לזום, ועד אז אפשר להתחיל לתרגל באתר.",
        buttons: ["קיבלתי", "יש לי שאלה"],
      },
    ],
  },
  {
    id: "lesson-reminder",
    title: "תזכורת לשיעור פרטי",
    when: "לפני שיעור פרטי. עוד אין תזמון בקוד: צריך להחליט כמה זמן לפני, ומאיפה נלקח מועד השיעור.",
    status: "unwired",
    current: {
      template: "lesson_reminder_1126",
      body: "היי {{1}}, תזכורת לשיעור הפרטי באנגלית שנקבע עבורך. לקראת השיעור מומלץ להכין שאלות, תרגולים שביצעת ונושאים שברצונך לחזק לקראת מבחן האמירנט.",
      buttons: ["מאשר הגעה", "צריך לתאם מחדש"],
    },
    options: [],
  },
  {
    id: "guide-followup",
    title: "המשך אחרי הורדת המדריך",
    when: "אחרי שמישהו הוריד את המדריך החינמי. עוד אין חיבור בקוד.",
    status: "unwired",
    current: {
      template: "guide_download_followup_1126",
      body: "היי {{1}}, בהמשך להורדת מדריך האמירנט, רצינו לוודא שהקובץ התקבל ושהמידע ברור. אם יש נושא מסוים במבנה הבחינה, אוצר מילים או ניהול זמן שדורש הבהרה, אפשר להשיב כאן ונכוון אותך.",
      buttons: ["קיבלתי את המדריך", "יש לי שאלה"],
    },
    options: [],
  },
  {
    id: "checkin",
    title: "בדיקת התקדמות",
    when: "למי שנרשם ולא קנה. זו הודעה שיווקית: רק למי שאישר לקבל הודעות.",
    status: "unwired",
    current: {
      template: "study_progress_checkin_1126",
      body: "שלום {{1}}, אם עדיין מתכוננים לאמירנט, זה זמן טוב לבדוק איפה עומדים ומה כדאי לחזק לפני הבחינה. אפשר לחזור אלינו עם היעד שלך, מועד הבחינה ורמת האנגלית הנוכחית, ונכוון אותך למסלול הכנה מתאים.",
      buttons: ["רוצה הכוונה", "לא רלוונטי כרגע"],
    },
    options: [],
  },
];
