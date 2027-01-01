import { P } from "./phrases"

export const SITE = "https://daily-philosophy-zeta.vercel.app/"
const SUBJECTS = ["calm", "courage", "freedom", "time", "self", "others", "doing", "wonder"]

export const today = () => {
  const d = new Date()
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5)
}

// How often "Another one" was tapped today. It starts again at 0 each day.
export const taps = () => {
  const s = Storage.get<{ day: number, k: number }>("another")
  return s?.day === today() ? s.k : 0
}

// Today's phrase, moved on by each tap. Small widgets take the next one that fits.
export function phrase(subject: string, most = 999) {
  const s = (subject ?? "").trim().toLowerCase()
  const L = SUBJECTS.includes(s) ? P.filter(p => p[2] === s) : P
  let i = (today() * 47 + taps() * 31) % L.length
  for (let n = 0; n < L.length && L[i][3].length > most; n++) i = (i + 1) % L.length
  const [id, who, t, q, note] = L[i]
  return { id, who, t, q, note }
}
