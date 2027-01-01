// COMPITI: what is left in each category. A tap ticks a to-do, and it goes away until it is due again.
import { Button, Gauge, HStack, Image, Link, Rectangle, Script, Spacer, Text, VStack, Widget } from "scripting"
import { Item, Often, SIGN, list, load, look, sync, title, today } from "./core"
import { Edit, Fold, Frequency, Remove, Tick, Turn } from "./app_intents"

const f = Widget.family, { width, height } = Widget.displaySize
const small = f === "systemSmall", medium = f === "systemMedium"
const FULL = { maxWidth: "infinity", maxHeight: "infinity" } as const, LEFT = { maxWidth: "infinity", alignment: "leading" } as const
// As wide as there is room, and exactly this high
const bar = (h: number, alignment: "leading" | "center" = "center") => ({ maxWidth: "infinity", minHeight: h, maxHeight: h, alignment } as const)
const go = (to = "") => Script.createRunSingleURLScheme(Script.name, { to })

// The colours follow the colour that is picked in the app
type Hex = `#${string}`
const rgb = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), hex = (a: number[]) => ("#" + a.map(v => Math.round(v).toString(16).padStart(2, "0")).join("")) as Hex
const mix = (a: string, b: string, t: number) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t))
const lum = (c: string) => rgb(c).map(v => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0)
const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
function palette(c = "") {
  const bg = (/^#[0-9a-f]{6}$/i.test(c) ? c : "#2046b4") as Hex, dark = contrast(bg, "#ffffff") >= contrast(bg, "#14161c"), ink: Hex = dark ? "#ffffff" : "#14161c", black = lum(bg) < 0.02
  return { bg, ink, soft: mix(bg, ink, 0.84), well: dark ? mix(bg, black ? "#ffffff" : "#000000", black ? 0.12 : 0.25) : mix(bg, "#000000", 0.08), sun: (dark && contrast("#f6da6f", bg) >= 4.5 ? "#f6da6f" : ink) as Hex }
}

async function main() {
  if (load().code && Date.now() - load().at > 8000) await sync()
  const s = load(), L = list(s), l = look(), C = palette(s.data.todoset.colour?.c), now = new Date()
  // New data twice an hour, and the daily to-dos come back at midnight
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 2), soon = new Date(Date.now() + 30 * 60000)
  const reload = { policy: "after", date: soon < midnight ? soon : midnight } as const
  const left = L.left(), total = L.items.length, say = !s.code ? "Log in" : left ? left + (left === 1 ? " to-do left" : " to-dos left") : "All done"

  if (f === "accessoryInline") return Widget.present(<Text>{say}</Text>, reload)
  if (f === "accessoryCircular") return Widget.present(<Gauge value={total - left} min={0} max={Math.max(1, total)} label={<Text>To-dos</Text>} currentValueLabel={<Text>{s.code ? String(left) : "–"}</Text>} gaugeStyle="accessoryCircularCapacity" />, reload)
  if (f === "accessoryRectangular") { const next = L.items.find(x => !L.gone(x)); return Widget.present(<VStack alignment="leading" spacing={0} frame={LEFT}><Text font={15} fontWeight="semibold" lineLimit={1}>{say}</Text><Text font={15} foregroundStyle="secondaryLabel" lineLimit={2}>{next ? title(next) : "Nothing open"}</Text></VStack>, reload) }

  const pad = small ? 14 : 16, w = width - pad * 2
  const T = (p: { t: string, s: number, c?: Hex, b?: "heavy" | "bold" | "semibold", lines?: number, fill?: boolean, min?: number }) =>
    <Text font={p.s} fontDesign="rounded" fontWeight={p.b ?? "heavy"} foregroundStyle={p.c ?? C.ink} lineLimit={p.lines ?? 1} minScaleFactor={p.min ?? 0.8} multilineTextAlignment="leading" frame={p.fill ? LEFT : undefined}>{p.t}</Text>
  const icon = (name: string, label: string, c: Hex = C.ink, size = 15) => <Image systemName={name} font={size} fontWeight="bold" foregroundStyle={c} accessibilityLabel={label} />
  const chip = (child: any, o: { w: number, h?: number, bg?: Hex }) => <HStack spacing={3} frame={{ width: o.w, height: o.h ?? 32 }} background={{ style: o.bg ?? C.well, shape: { type: "rect", cornerRadius: 10 } }}>{child}</HStack>
  const shell = (children: any) => Widget.present(<VStack alignment="leading" spacing={small ? 4 : 6} padding={pad} frame={{ width, height, alignment: "topLeading" }} widgetBackground={C.bg}>{children}</VStack>, reload)

  if (!s.code || !L.groups.length) return shell(<Link url={go()}><VStack alignment="leading" spacing={6} frame={{ ...FULL, alignment: "leading" }}>
    {icon("checklist", "Compiti", C.sun, 34)}<Spacer />
    <T t="Compiti" s={small ? 20 : 28} c={C.sun} /><T t={!s.code ? "Tap here to log in" : s.state === "away" ? "No connection" : "Tap to add a to-do"} s={15} b="semibold" lines={2} /></VStack></Link>)

  // With the name of a category as the widget's parameter, this copy shows only that one
  const want = (Widget.parameter ?? "").trim().toLowerCase(), solo = want ? L.groups.find(g => g.n.toLowerCase() === want) : undefined
  const tab = solo ?? L.groups.find(g => g.id === l.tab) ?? [...L.groups].sort((a, b) => L.left(b.id) - L.left(a.id))[0]
  const at = L.groups.indexOf(tab), beside = (n: number) => L.groups[(at + n + L.groups.length) % L.groups.length].id, here = L.left(tab.id), edit = l.edit && !small
  const mine = L.items.filter(x => x.g === tab.id), last = l.day === today() ? L.items.find(x => x.id === l.last && L.done(x)) : undefined

  // Main to-dos, and the sub-tasks of the one that is open
  // The open one comes first, so that its sub-tasks have room
  const top = (x: Item) => (!edit && l.open === x.id ? 0 : 1)
  const rows = mine.filter(x => !x.p).sort((a, b) => top(a) - top(b)).flatMap(x => edit ? [x, ...L.kids(x)] : L.done(x) ? [] : [x, ...(small || l.open === x.id ? L.kids(x).filter(y => !L.done(y)) : [])])
  const perRow = 3, chips = !small && !medium && !solo ? L.groups.slice(0, 9) : [], chipRows = Math.ceil(chips.length / perRow)
  const head = 32, rowH = edit ? 62 : medium ? 38 : 37, room = height - pad * 2 - head - 6 - (chipRows ? chipRows * 36 + (chipRows - 1) * 6 + 6 : 0)
  const fits = small ? 1 : Math.max(1, Math.floor(room / rowH)), over = rows.length > fits, shown = rows.slice(0, over && !small && fits > 2 ? fits - 1 : fits), more = rows.length - shown.length

  const row = (x: Item) => {
    const K = L.kids(x)
    return <HStack spacing={8} frame={bar(rowH)}>
      <Button intent={Tick({ id: x.id, done: true })} buttonStyle="plain">
        <HStack spacing={10} frame={bar(rowH, "leading")} contentShape="rect">
          {x.p ? <Rectangle fill={C.soft} opacity={0.45} frame={{ width: 2, height: rowH - 10 }} padding={{ leading: 10, trailing: 4 }} /> : null}
          {icon("circle", "Tick", C.ink, 22)}
          <T t={title(x) + (L.freq(x) ? " " + SIGN[L.freq(x)] : "")} s={medium ? 15 : 16} b={x.p ? "bold" : "heavy"} lines={1} min={0.7} fill />
        </HStack>
      </Button>
      {K.length ? <Button intent={Fold({ id: x.id })} buttonStyle="plain">{chip([<T t={`${K.filter(L.done).length}/${K.length}`} s={13} />, icon(l.open === x.id ? "chevron.up" : "chevron.down", l.open === x.id ? "Close" : "Open", C.ink, 11)], { w: 58, h: 32 })}</Button> : null}
    </HStack>
  }
  const TURN: Often[] = ["daily", "weekly", "monthly", ""]
  const editRow = (x: Item) => {
    const to = TURN[(TURN.indexOf(x.e) + 1) % 4], name = (e: Often) => e || (x.p ? "like main" : "once"), sure = l.sure === x.id && l.until > Date.now()
    return <VStack alignment="leading" spacing={3} frame={bar(rowH, "leading")}>
      <HStack spacing={6}>{x.p ? icon("arrow.turn.down.right", "Sub-task", C.soft, 11) : null}<T t={title(x)} s={15} fill min={0.7} /><T t={`${name(x.e)} ${SIGN[x.e]}`} s={13} b="semibold" c={C.soft} /></HStack>
      <HStack spacing={8}>
        <Button intent={Frequency({ id: x.id, to })} buttonStyle="plain"><HStack frame={bar(32)} background={{ style: C.well, shape: { type: "rect", cornerRadius: 10 } }}><T t={"Make " + name(to)} s={13} c={C.sun} /></HStack></Button>
        <Button intent={Remove({ id: x.id })} buttonStyle="plain">{chip(<T t={sure ? "Tap again" : "Remove"} s={13} />, { w: 92 })}</Button>
      </HStack></VStack>
  }
  const undo = last && !edit ? <Button intent={Tick({ id: last.id, done: false, undo: true })} buttonStyle="plain">{chip(<T t="Undo" s={13} c={C.sun} />, { w: 54 })}</Button> : null
  const nothing = <VStack alignment="leading" spacing={4} frame={{ ...FULL, alignment: "topLeading" }} padding={{ top: 6 }}>{icon("checkmark.circle.fill", "Done", C.sun, 26)}<T t={mine.length ? "All done here" : "Nothing here yet"} s={small ? 17 : 20} /></VStack>

  if (small) { const x = rows[0]; return shell([
    solo ? <T t={`${tab.n} · ${here || "done"}`} s={13} c={C.sun} fill /> : <Button intent={Turn({ to: beside(1) })} buttonStyle="plain"><HStack spacing={3} frame={bar(24, "leading")} contentShape="rect"><T t={`${tab.n} · ${here || "done"}`} s={13} c={C.sun} />{icon("chevron.right", "Next category", C.sun, 11)}</HStack></Button>,
    x ? <Link url={go(tab.id)}><VStack frame={{ ...FULL, alignment: "topLeading" }}><T t={title(x) + (L.freq(x) ? " " + SIGN[L.freq(x)] : "")} s={20} lines={3} min={0.7} fill /></VStack></Link> : nothing,
    x || undo ? <HStack spacing={6}>{x ? <Button intent={Tick({ id: x.id, done: true })} buttonStyle="plain"><HStack frame={bar(34)} background={{ style: C.sun, shape: "capsule" }}><T t="Done" s={15} c={C.bg} /></HStack></Button> : null}
      {last ? <Button intent={Tick({ id: last.id, done: false, undo: true })} buttonStyle="plain"><HStack frame={{ width: 34, height: 34 }} background={{ style: C.well, shape: "circle" }}>{icon("arrow.uturn.backward", "Undo", C.ink, 14)}</HStack></Button> : null}</HStack> : null]) }

  const arrow = (name: string, n: number, label: string) => solo || L.groups.length < 2 || chips.length ? null : <Button intent={Turn({ to: beside(n) })} buttonStyle="plain">{chip(icon(name, label), { w: 34 })}</Button>
  shell([
    <HStack spacing={6} frame={bar(head)}>
      {arrow("chevron.left", -1, "Last category")}{arrow("chevron.right", 1, "Next category")}
      <Link url={go(tab.id)}><HStack spacing={6} frame={bar(head, "leading")}><T t={tab.n} s={medium ? 19 : 24} c={C.sun} min={0.6} /><T t={s.state === "away" && Object.keys(s.due).length ? "offline" : here ? here + " left" : "done"} s={13} b="bold" c={C.soft} /></HStack></Link>
      {undo}
      <Link url={go(tab.id)}>{chip(icon("plus", "Add a to-do", C.sun), { w: 34 })}</Link>
      <Button intent={Edit({ on: !edit })} buttonStyle="plain">{chip(icon(edit ? "checkmark" : "pencil", edit ? "Finish" : "Edit", edit ? C.bg : C.ink), { w: 34, bg: edit ? C.sun : C.well })}</Button>
    </HStack>,
    chips.length ? <VStack spacing={6}>{Array.from({ length: chipRows }, (_, r) => <HStack spacing={6}>{Array.from({ length: perRow }, (_, c) => {
      const g = chips[r * perRow + c]; if (!g) return <Spacer frame={{ width: (w - 12) / 3, height: 36 }} />
      const on = g.id === tab.id, n = L.left(g.id)
      return <Button intent={Turn({ to: g.id })} buttonStyle="plain"><HStack spacing={4} padding={{ horizontal: 9 }} frame={{ width: (w - 12) / 3, height: 36 }} background={{ style: on ? C.ink : C.well, shape: { type: "rect", cornerRadius: 10 } }}>
        <T t={g.n} s={14} c={on ? C.bg : C.ink} min={0.65} fill /><T t={n ? String(n) : "✓"} s={14} c={on ? C.bg : C.sun} /></HStack></Button>
    })}</HStack>)}</VStack> : null,
    shown.length ? <VStack alignment="leading" spacing={0} frame={{ ...FULL, alignment: "topLeading" }}>
      {shown.map(edit ? editRow : row)}
      {more && fits > 2 ? <Link url={go(tab.id)}><HStack frame={bar(30, "leading")}><T t={`${more} more`} s={14} b="bold" c={C.soft} /></HStack></Link> : null}
    </VStack> : nothing])
}

main()
