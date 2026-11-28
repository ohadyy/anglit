// The one place for the webinar's facts. The landing page, checkout, confirmation and account all read these.
// Pure (no DB), so pricing.ts and content files can import it.

export const WEBINAR = {
  startsAt: new Date("2026-12-01T17:00:00+02:00"),
  // It runs about an hour (the calendar file blocks this long)
  durationMinutes: 60,
  // The early price ends the moment this passes (Israel time). The label below must say the day before.
  priceRisesAt: new Date("2026-11-30T00:00:00+02:00"),
  earlyIls: 47,
  laterIls: 97,
  seats: 75,
  // The count of seats left is shown only at or below this: "75 of 75 left" reads as an empty room and nobody wants to be first
  showSeatsAtOrBelow: 15,
  // Display strings, kept next to the dates above: change both together
  whenLabel: "יום שלישי, 1.12, בשעה 17:00",
  priceRiseLabel: "30.11",
  earlyUntilLabel: "29.11",
} as const;

/** What the webinar costs right now */
export const webinarPrice = (now = new Date()) => (now < WEBINAR.priceRisesAt ? WEBINAR.earlyIls : WEBINAR.laterIls);
