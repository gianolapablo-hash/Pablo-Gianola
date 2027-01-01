// Daily Philosophy widget
const SITE = "https://daily-philosophy-zeta.vercel.app/"
const fm = FileManager.local()
const at = n => fm.joinPath(fm.documentsDirectory(), "phil-" + n)

// The same day number as the website
const now = new Date()
const day = Math.round(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5)

// Downloads once, then works without internet
async function phrases() {
  const p = at("phrases.json")
  try {
    const r = new Request(SITE + "phrases.json")
    r.timeoutInterval = 8
    const j = await r.loadJSON()
    if (j.length) fm.writeString(p, JSON.stringify(j))
  } catch (e) {}
  return fm.fileExists(p) ? JSON.parse(fm.readString(p)) : []
}
async function picture(name) {
  const p = at(name + ".jpg")
  if (!fm.fileExists(p)) {
    try {
      const r = new Request(SITE + name + ".jpg")
      r.timeoutInterval = 8
      fm.writeImage(p, await r.loadImage())
    } catch (e) { return null }
  }
  return fm.readImage(p)
}

// Your own phrases, from the copy you choose
const own = () => fm.fileExists(at("own.json")) ? JSON.parse(fm.readString(at("own.json"))) : []
async function choose() {
  const d = JSON.parse(fm.readString(await DocumentPicker.openFile()))
  const hide = d.hide || {}, edit = d.edit || {}
  const mine = Object.values(d.own || {}).map(x => ({ q: x.q, a: x.a || "" }))
  for (const [id, q] of (d.note && d.note.q) || [])
    if (!hide[id]) mine.push({ q: (edit[id] && edit[id].q) || q, a: (edit[id] && edit[id].a) || "" })
  fm.writeString(at("own.json"), JSON.stringify(mine))
  return mine.length
}

async function today() {
  const Q = await phrases(), M = own(), S = ["pool", "steps", "hall", "ruin", "cape", "jars", "hill", "night"]
  // Every third day it is one of yours
  if (M.length && (day % 3 === 0 || !Q.length)) return { ...M[(day / 3 | 0) % M.length], p: S[day % 8] }
  return Q.length ? Q[day * 47 % Q.length] : { q: "Connect to the internet once to start.", a: "", p: "cape" }
}

async function build(size) {
  const t = await today(), w = new ListWidget(), lock = size.startsWith("accessory")
  w.url = SITE
  w.refreshAfterDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 1)
  if (!lock) {
    w.backgroundColor = new Color("#1054b8")
    const img = await picture(t.p)
    if (img) {
      const W = size === "small" ? 340 : 720, H = size === "small" || size === "medium" ? 340 : 760
      const c = new DrawContext(), h = W * img.size.height / img.size.width
      c.size = new Size(W, H)
      c.respectScreenScale = false
      const k = Math.max(1, H / h), y = Math.min(0, Math.max(H - h * k, H / 2 - h * k * .5))
      c.drawImageInRect(img, new Rect((W - W * k) / 2, y, W * k, h * k))
      c.setFillColor(new Color("#04183a", .5))
      c.fillRect(new Rect(0, 0, W, H))
      w.backgroundImage = c.getImage()
    }
  }
  const n = t.q.length, base = lock ? 13 : { small: 17, medium: 21 }[size] || 30
  const f = lock ? 13 : Math.round(base * (n > 150 ? .65 : n > 80 ? .8 : 1))
  w.addSpacer()
  const q = w.addText(t.q)
  q.font = new Font("Georgia-Bold", f)
  q.textColor = Color.white()
  q.centerAlignText()
  q.minimumScaleFactor = .5
  if (t.a) {
    w.addSpacer(lock ? 2 : 6)
    const a = w.addText(t.a)
    a.font = new Font("Georgia", lock ? 11 : Math.max(11, Math.round(base * .68)))
    a.textColor = new Color("#ffffff", .85)
    a.centerAlignText()
    a.lineLimit = 1
    a.minimumScaleFactor = .7
  }
  w.addSpacer()
  return w
}

if (config.runsInWidget) Script.setWidget(await build(config.widgetFamily || "medium"))
else {
  const m = new Alert()
  m.title = "Daily Philosophy"
  m.message = own().length ? own().length + " of your own phrases are loaded." : "Add your own phrases, or just see the widget."
  m.addAction("Load my phrases")
  m.addAction("Show the widget")
  m.addCancelAction("Close")
  const c = await m.presentAlert()
  if (c === 0) {
    const r = new Alert()
    try { r.title = (await choose()) + " phrases loaded" } catch (e) { r.title = "That file could not be read" }
    r.addAction("OK")
    await r.presentAlert()
  }
  if (c >= 0) await (await build("medium")).presentMedium()
}
Script.complete()
