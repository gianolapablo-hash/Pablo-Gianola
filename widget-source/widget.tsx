// DAILY PHILOSOPHY: the phrase of the day, another one at a tap, and the way into the app.
import { Button, HStack, Image, Link, Rectangle, Script, Spacer, Text, VStack, Widget, ZStack, fetch } from "scripting"
import { PHOTO } from "./phrases"
import { phrase } from "./today"
import { AnotherOne } from "./app_intents"

const f = Widget.family, { width, height } = Widget.displaySize
const small = f === "systemSmall", medium = f === "systemMedium", large = f === "systemLarge"
const WHITE = "#FFFFFF", SOFT = "rgba(255, 255, 255, 0.88)"
const FULL = { maxWidth: "infinity", maxHeight: "infinity" } as const

// Downloads the photo once and keeps it, so it is there without internet too
async function photo(id: string) {
  const w = Math.round(width * 2), h = Math.round(height * 2)
  const path = `${FileManager.appGroupDocumentsDirectory}/philosophy-${id}-${w}x${h}.jpg`
  try {
    if (!FileManager.existsSync(path)) {
      const r = await fetch(`https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&fit=crop&fm=jpg&q=70`, { timeout: 8 })
      if (!r.ok) return null
      await FileManager.writeAsData(path, await r.data())
    }
    return path
  } catch { return null }
}

async function main() {
  // At midnight the next phrase comes
  const d = new Date(), midnight = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 0, 1)
  const reload = { policy: "after", date: midnight } as const

  if (f === "accessoryCircular") return Widget.present(<Image systemName="book.fill" font={28} />, reload)
  if (f === "accessoryInline") return Widget.present(<Text>{"Today: " + phrase(Widget.parameter).who}</Text>, reload)
  if (f === "accessoryRectangular") return Widget.present(
    <Text font={15} fontWeight="semibold" lineLimit={3} minScaleFactor={0.8} frame={{ maxWidth: "infinity", alignment: "leading" }}>{phrase(Widget.parameter, 62).q}</Text>, reload)

  const p = phrase(Widget.parameter, small ? 62 : 999), n = p.q.length, [id, ground] = PHOTO[p.t], path = await photo(id)
  const size = small ? (n > 40 ? 15 : 17) : medium ? (n > 62 ? 17 : 20) : n > 76 ? 20 : 28

  const words = <Link url={Script.createRunSingleURLScheme(Script.name, { phrase: p.id })}>
    <VStack spacing={small ? 4 : 8} frame={FULL}>
      <Text font={size} fontWeight="semibold" foregroundStyle={WHITE} lineLimit={small || medium ? 5 : 7} minScaleFactor={0.75} multilineTextAlignment="center" widgetAccentable>{p.q}</Text>
      <Text font={small ? 13 : 15} foregroundStyle={SOFT} lineLimit={1} minScaleFactor={0.75}>{p.who}</Text>
      {small || medium || large ? null : <Text font={15} foregroundStyle={SOFT} lineLimit={4} minScaleFactor={0.87} multilineTextAlignment="center" padding={{ top: 12 }}>{p.note}</Text>}
    </VStack>
  </Link>
  const another = <Button intent={AnotherOne(undefined)} buttonStyle="plain" accessibilityLabel="Another one">
    <Image systemName="arrow.clockwise" font={16} fontWeight="bold" foregroundStyle={WHITE} frame={{ width: 32, height: 32 }} background={{ style: "rgba(255, 255, 255, 0.2)", shape: "circle" }} />
  </Button>

  Widget.present(<ZStack frame={{ width, height }} widgetBackground={ground}>
    {path ? <Image filePath={path} resizable scaleToFill frame={{ width, height }} clipped widgetAccentedRenderingMode="desaturated" /> : null}
    <Rectangle fill="rgba(0, 0, 0, 0.5)" frame={{ width, height }} />
    {medium
      ? <HStack spacing={8} padding={20} frame={FULL}><Spacer frame={{ width: 32 }} />{words}{another}</HStack>
      : <VStack spacing={4} padding={small ? 14 : 20} frame={FULL}>{words}{another}</VStack>}
  </ZStack>, reload)
}

main()
