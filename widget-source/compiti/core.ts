// The to-dos of the Compiti app: the same account, the same list and the same rules.
import { fetch } from "scripting"

export const SITE = "https://daily-philosophy-zeta.vercel.app/compiti/"
const DB = "https://lzddqhaczslcntddphwh.supabase.co/rest/v1/rpc/sync", KEY = "sb_publishable_iK2l7T8lpKSJyt7UXgVjtg_ryFrAls5"
const DOCS = ["todo", "todogroup", "todoset"]

export type Often = "daily" | "weekly" | "monthly" | ""
export type Todo = { g: string, p: string, t: string, e: Often, o: number, d: string }
export type Item = Todo & { id: string }
type Dict<V> = { [key: string]: V }
type Saved = { code: string, data: { todo: Dict<Todo>, todogroup: Dict<{ n: string, o: number }>, todoset: Dict<{ c: string }> }, rev: number, max: number, due: Dict<number>, at: number, state: string }
// What the widget shows: the category, the open to-do, the edit mode, the last tick and a Remove that waits for its second tap
export type Look = { tab: string, open: string, edit: boolean, last: string, was: string, day: string, sure: string, until: number }

const empty = (code = ""): Saved => ({ code, data: { todo: {}, todogroup: {}, todoset: {} }, rev: 0, max: 0, due: {}, at: 0, state: "" })
export const load = (): Saved => Storage.get<Saved>("compiti") ?? empty()
const save = (s: Saved) => { Storage.set("compiti", s) }
export const look = (): Look => ({ tab: "", open: "", edit: false, last: "", was: "", day: "", sure: "", until: 0, ...(Storage.get<Partial<Look>>("look") ?? {}) })
export const setLook = (o: Partial<Look>) => { Storage.set("look", { ...look(), ...o }) }
export function account(code: string) { if (code !== load().code) { save(empty(code)); Storage.remove("look") } }
export const stale = () => { const s = load(); s.at = 0; save(s) }

export const SIGN: { [key: string]: string } = { daily: "☀️", weekly: "📆", monthly: "🌕", "": "" }
const two = (n: number) => String(n).padStart(2, "0"), ymd = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`
export const today = () => ymd(new Date())
const monday = (s: string) => { const [y, m, d] = s.split("-").map(Number), x = new Date(y, m - 1, d); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return ymd(x) }

// Everything that the widget needs to know about the list
export function list(s = load()) {
  const T = s.data.todo, G = s.data.todogroup, by = (a: { id: string, o: number }, b: { id: string, o: number }) => a.o - b.o || (a.id < b.id ? -1 : 1)
  const groups = Object.entries(G).map(([id, g]) => ({ id, ...g })).sort(by)
  const items: Item[] = Object.entries(T).map(([id, x]) => ({ id, ...x })).filter(x => G[x.g] && (!x.p || T[x.p])).sort(by)
  const main = (x: Todo) => (x.p ? T[x.p] : undefined), freq = (x: Todo): Often => x.e || main(x)?.e || "", t = today()
  const done = (x: Todo) => { const f = freq(x); return !!x.d && (f === "daily" ? x.d === t : f === "weekly" ? monday(x.d) === monday(t) : f === "monthly" ? x.d.slice(0, 7) === t.slice(0, 7) : true) }
  const gone = (x: Todo) => { const m = main(x); return done(x) || (!!m && done(m)) }
  return { groups, items, freq, done, gone, kids: (x: Item) => (x.p ? [] : items.filter(y => y.p === x.id)), left: (g?: string) => items.filter(x => (!g || x.g === g) && !gone(x)).length, total: (g: string) => items.filter(x => x.g === g).length }
}
export const title = (x: Todo) => x.t.replace(/\[([^\]]+)\]\(https?:\/\/[^)\s]+\)/g, "$1").replace(/https?:\/\/(www\.)?([^\s<>]+)/g, (_, w, u) => (u.length > 30 ? u.slice(0, 29) + "…" : u))

// Changes a to-do here at once. sync() sends it.
export function change(id: string, o: Partial<Todo> | null) {
  const s = load(), x = s.data.todo[id]
  if (!x) return
  if (o) s.data.todo[id] = { ...x, ...o }; else delete s.data.todo[id]
  s.max = Math.max(Date.now(), s.max + 1); s.due["todo\n" + id] = s.max
  save(s)
}

const fine = (d: string, v: any) => !!v && typeof v === "object" && (d === "todo" ? [v.g, v.p, v.t, v.d].every(x => typeof x === "string") && v.e in SIGN && Number.isFinite(v.o) : d === "todogroup" ? typeof v.n === "string" && Number.isFinite(v.o) : typeof v.c === "string")
export async function sync() {
  const s = load()
  if (!s.code) return
  const sent = { ...s.due }, items = Object.keys(sent).slice(0, 200).map(id => { const i = id.indexOf("\n"), d = id.slice(0, i), k = id.slice(i + 1); return { d, k, v: (s.data as any)[d]?.[k] ?? null, t: sent[id] } })
  try {
    const r = await fetch(DB, { method: "POST", headers: { apikey: KEY, "content-type": "application/json" }, body: JSON.stringify({ p_code: s.code, p_since: s.rev, p_items: items, p_new: false, p_docs: DOCS }), timeout: 8 })
    if (!r.ok) throw new Error(String(r.status))
    const a = await r.json() as { error?: string, rev: number, items: { d: string, k: string, v: any, t: number }[] }
    const n = load()                                        // something may have been tapped in the meantime
    if (n.code !== s.code) return
    if (a.error) { n.state = a.error; n.at = Date.now(); return save(n) }
    for (const x of items) { const id = x.d + "\n" + x.k; if (n.due[id] === x.t) delete n.due[id] }
    for (const { d, k, v, t } of a.items) {
      const id = d + "\n" + k, D = (n.data as any)[d]
      if (!D || k === "__proto__") continue
      n.max = Math.max(n.max, t)
      if (n.due[id]) { n.due[id] = Math.max(n.due[id], t + 1); continue }
      if (v === null) delete D[k]; else if (fine(d, v)) D[k] = v
    }
    n.rev = a.rev; n.at = Date.now(); n.state = "ok"; save(n)
  } catch { const n = load(); n.state = "away"; save(n) }
}
