// Runs when the script is opened in the app: shows how the widget looks.
import { Script, Widget } from "scripting"

async function main() {
  Widget.reloadAll()
  await Widget.preview({ family: "systemMedium" })
  Script.exit()
}

main()
