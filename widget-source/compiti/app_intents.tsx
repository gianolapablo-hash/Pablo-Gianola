import { AppIntentManager, AppIntentProtocol, Widget } from "scripting"
import { Often, change, load, look, setLook, sync, today } from "./core"

const one = <T,>(name: string, perform: (p: T) => Promise<void>) => AppIntentManager.register<T>({
  name, protocol: AppIntentProtocol.AppIntent, perform: async p => { await perform(p); Widget.reloadAll() }
})

export const Tick = one<{ id: string, done: boolean, undo?: boolean }>("Tick", async ({ id, done, undo }) => {
  const was = load().data.todo[id]?.d ?? ""
  change(id, { d: done ? today() : undo ? look().was : "" })
  setLook(done ? { last: id, was, day: today() } : { last: "" })
  await sync()
})
export const Turn = one<{ to: string }>("Turn", async ({ to }) => setLook({ tab: to, last: "", sure: "" }))
export const Fold = one<{ id: string }>("Fold", async ({ id }) => setLook({ open: look().open === id ? "" : id }))
export const Edit = one<{ on: boolean }>("Edit", async ({ on }) => setLook({ edit: on, sure: "", last: "" }))
export const Frequency = one<{ id: string, to: Often }>("Frequency", async ({ id, to }) => { change(id, { e: to }); await sync() })
// The first tap only asks
export const Remove = one<{ id: string }>("Remove", async ({ id }) => {
  const l = look()
  if (l.sure !== id || l.until < Date.now()) return setLook({ sure: id, until: Date.now() + 20000 })
  for (const [k, x] of Object.entries(load().data.todo)) if (x.p === id) change(k, null)
  change(id, null); setLook({ sure: "" })
  await sync()
})
