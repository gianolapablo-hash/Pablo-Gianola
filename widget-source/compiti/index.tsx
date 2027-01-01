// Opens the Compiti app full screen, on the category that was tapped in the widget.
// When you log in here, the widget gets the same account.
import { Script, Widget } from "scripting"
import { SITE, account, list, load, stale, sync } from "./core"

async function main() {
  const id = String(Script.queryParameters?.to ?? "")
  const web = new WebViewController()
  await web.addScriptMessageHandler("account", (p: { code?: string }) => {
    const code = String(p?.code ?? "")
    if (code === "" || /^[A-HJ-NP-Z2-9]{16}$/.test(code)) account(code)
    return true
  })
  // Links in a to-do open in their own app or in Safari
  web.onNavigationAction = action => {
    const url = action.url ?? ""
    if (!/^https?:/i.test(url) || url.startsWith(SITE)) return "allow"
    Safari.openURL(url)
    return "cancel"
  }
  web.loadURL(SITE + (list(load()).groups.some(g => g.id === id) ? "#" + encodeURIComponent(id) : ""))
  await web.present({ fullscreen: true, navigationTitle: "Compiti" })
  web.dispose()
  stale()
  await sync()
  Widget.reloadAll()
  Script.exit()
}

main()
