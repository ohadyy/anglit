// Copy for the one-time webinar page (/webinar). Paid traffic lands here, so it leads with the question people are
// asking, shows the price and seats early, and repeats one action. Every claim is something we can stand behind:
// the change in the psychometric is official, the talk about a harder Amirnet is told as talk, and the seats and prices are real.

import { WEBINAR } from "@/lib/webinar";

export const webinarCopy = {
  eyebrow: `וובינר חד פעמי · ${WEBINAR.whenLabel}`,
  // The h1 is a question; the part inside [[ ]] gets the pink marker
  headline: "שמעתם שאמירנט הולך להיות [[קשה יותר]]?",
  sub: "אנחנו לא יודעים אם זה נכון. אנחנו כן יודעים שאפשר להגיע לאמירנט מוכנים בכל מקרה: וובינר אחד של כשעה, עם כל מה שצריך לדעת.",
  cta: "אני רוצה מקום בוובינר",
  ctaShort: "שריינו מקום",
  ctaOwned: "כבר יש לכם מקום, לפרטים",

  countdownCaption: "הוובינר מתחיל בעוד",
  oneTime: `וובינר חד פעמי, אונליין · מוגבל ל-${WEBINAR.seats} משתתפים`,
  earlyLine: `המחיר עולה ל-${WEBINAR.laterIls} ₪ ב-${WEBINAR.priceRiseLabel}`,
  seatsLine: (left: number) => `נשארו ${left} מקומות מתוך ${WEBINAR.seats}`,
  // A real deadline, counted to the moment the price rises: days, then hours in the last two days
  earlyLeft: (ms: number) => {
    const hours = Math.max(1, Math.ceil(ms / 3_600_000));
    const left = hours > 48 ? `${Math.ceil(hours / 24)} ימים` : hours === 1 ? "שעה אחת" : hours === 2 ? "שעתיים" : `${hours} שעות`;
    return `נשארו ${left} למחיר ${WEBINAR.earlyIls} ₪`;
  },
  limitLine: `מוגבל ל-${WEBINAR.seats} משתתפים`,
  closedFull: `כל ${WEBINAR.seats} המקומות נתפסו.`,
  closedOver: "הוובינר כבר התקיים.",

  whyNowTitle: "למה דווקא עכשיו",
  whyNow: [
    "ממועד דצמבר 2026 האנגלית כבר לא חלק מהפסיכומטרי, והיא נבדקת רק באמירנט. כל מוסד יחליט אם לשלב את הציון בקבלה.",
    "בין סטודנטים, ואפילו באוניברסיטאות, מדברים על שינוי באמירנט עצמו: מבחן חדש, פרקים נוספים ורמה גבוהה יותר.",
    "אנחנו לא יודעים אם זה נכון, ולא מתי זה יקרה. מה שכן אפשר: להתכונן למבחן שמכירים, עכשיו, לפני שמשהו משתנה.",
  ],

  insideTitle: "מה יש בוובינר",
  inside: [
    "איך המבחן בנוי: הפרקים, הזמנים, ואיך מחשבים את הציון",
    "איך מנהלים את הזמן בכל פרק, ומתי עדיף לדלג על שאלה",
    "הטעויות שמורידות הכי הרבה נקודות, ואיך נמנעים מהן",
    "טיפים וטריקים לכל סוג שאלה: השלמת משפטים, ניסוח מחדש והבנת הנקרא",
    "מה עושים בשבוע האחרון לפני המבחן",
  ],

  detailsTitle: "הפרטים",
  details: [
    { k: "מתי", v: WEBINAR.whenLabel },
    { k: "כמה זמן", v: "כשעה" },
    { k: "איפה", v: "אונליין. הקישור מגיע מיד אחרי התשלום" },
    { k: "כמה משתתפים", v: `עד ${WEBINAR.seats}` },
    { k: "מחיר", v: `${WEBINAR.earlyIls} ₪ עד ${WEBINAR.earlyUntilLabel}, ${WEBINAR.laterIls} ₪ אחר כך` },
  ],

  fitTitle: "למי זה מתאים",
  fitYes: "לכל מי שמתכונן לאמירנט: בפעם הראשונה, או אחרי ניסיון שלא יצא כמו שרציתם.",
  fitNoTitle: "פחות מתאים אם",
  fitNo: "אתם מחפשים אתר תרגול או סמינר מלא. הוובינר הוא כשעה של הסבר, לא תרגול יומי.",

  faqTitle: "שאלות נפוצות",
  faq: [
    { q: "מה כלול במחיר?", a: "השתתפות בוובינר החי בלבד. גישה לאתר התרגול והסימולציות לא כלולה, והיא נמכרת בנפרד." },
    { q: "איך מקבלים את הקישור?", a: "מיד אחרי התשלום. הוא מופיע בדף האישור ובאזור האישי באתר." },
    { q: "ומה אם אני לא יכול להגיע?", a: "תנאי הביטול וההחזרים מפורטים בעמוד מדיניות הביטול והחזרים, שמופיע גם לפני התשלום." },
  ],

  // The form on the page: a name and a phone number, no account
  formName: "שם פרטי",
  formPhone: "מספר טלפון",
  formPayNote: "התשלום מתבצע בדף מאובטח של קארדקום. פרטי הכרטיס לא עוברים דרכנו.",
  formCoupon: "קוד קופון (לא חובה)",
  // Follow us on Instagram, get 10% (works on trust: Instagram does not tell a website who follows)
  igButton: "עקבו אחרינו וקבלו 10% הנחה",
  igHint: "לוחצים, עוקבים באינסטגרם וחוזרים לכאן. ההנחה מופעלת אוטומטית.",
  igApplied: "תודה שעקבתם! 10% הנחה הופעלו, והמחיר הסופי יופיע בדף התשלום.",
  formErrors: {
    coupon: "קוד הקופון לא נמצא. אפשר לבדוק את הכתיב, או להשאיר את השדה ריק ולהמשיך.",
    name: "אנא כתבו שם.",
    phone: "מספר הטלפון לא נראה תקין. אפשר לכתוב אותו עם 05 בהתחלה, למשל 0501234567.",
    terms: "כדי להמשיך צריך לאשר את התקנון ומדיניות הביטול.",
    payment: "התשלום לא הושלם. לא הצלחנו לחייב את הכרטיס. אפשר לנסות שוב, או לפנות אלינו אם זה ממשיך לקרות.",
  } as Record<string, string>,

  // The ticket page after payment
  ticketKeep: "שמרו את הדף הזה: זה הכרטיס שלכם, ומשם נכנסים לוובינר.",
  ticketWhatsapp: "שלחו לעצמכם את הכרטיס בוואטסאפ",
  ticketNote: (when: string) => `הכרטיס שלי לוובינר אמירנט, ${when}:`,
  ticketReceiptTitle: "אישור תשלום",
  ticketCalendar: "הוספה ליומן",
  giftTitle: "מתנה לנרשמים",
  giftText: "המדריך הקצר שלנו לאמירנט: חמישה טיפים לפני שניגשים למבחן, בקובץ שנקרא בכמה דקות.",
  giftCta: "הורדת המדריך (PDF)",

  finalTitle: "המבחן לא מחכה, והמקומות מוגבלים",
};
