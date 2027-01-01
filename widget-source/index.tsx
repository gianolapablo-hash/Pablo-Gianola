// Opens the website full screen, on the phrase that was tapped in the widget.
// Phrases that are saved here stay on this phone, in this app.
import { Script, Widget } from "scripting"
import { SITE } from "./today"

async function main() {
  const id = String(Script.queryParameters?.phrase ?? "")
  const web = new WebViewController()

  // Videos and other sites open in their own app or in Safari
  web.onNavigationAction = action => {
    const url = action.url ?? ""
    if (!/^https?:/i.test(url) || url.startsWith(SITE)) return "allow"
    Safari.openURL(url)
    return "cancel"
  }

  web.loadURL(SITE + (/^\w+$/.test(id) ? "#p-" + id : ""))
  await web.present({ fullscreen: true, navigationTitle: "Philosophy" })
  web.dispose()
  Widget.reloadAll()
  Script.exit()
}

main()
