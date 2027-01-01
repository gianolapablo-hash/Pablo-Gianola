import { AppIntentManager, AppIntentProtocol, Widget } from "scripting"
import { taps, today } from "./today"

export const AnotherOne = AppIntentManager.register({
  name: "AnotherOne",
  protocol: AppIntentProtocol.AppIntent,
  perform: async (_: undefined) => {
    Storage.set("another", { day: today(), k: taps() + 1 })
    Widget.reloadAll()
  }
})
