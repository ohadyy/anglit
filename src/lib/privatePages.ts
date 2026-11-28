// Personal pages for private students (homework, practice sheets). The HTML lives in /private-pages,
// outside /public, and is served by app/p/[name]/route.ts only to the listed accounts and to staff.

const SHALEV = "rw65FlxLfLguE0BHOF4TD8Tuw2Tmhg2t"; // Shalev, success track (paid 2026-11-15)

const HADAR = "QS2MB7boxwQlVJfYUkwmbDr8GthCrX4q"; // Hadar

const RONI = "w0W2lVjOKZsO604jJppQjyY6BOaneuxY"; // Roni

const URI = "Ik9cT3ETwLYVEP3FyHc1f5lppu20aMTq"; // Uri (trial lesson, no seminar yet)

/** file name → user ids allowed to open it */
export const PRIVATE_PAGES: Record<string, readonly string[]> = {
  "shalev-homework-1.html": [SHALEV],
  "shalev-week1.html": [SHALEV],
  "shalev-week1-2.html": [SHALEV],
  "shalev-week1-3.html": [SHALEV],
  "shalev-week1-4.html": [SHALEV],
  "hadar-review.html": [HADAR],
  "roni-review.html": [RONI],
  "uri-review.html": [URI],
};
