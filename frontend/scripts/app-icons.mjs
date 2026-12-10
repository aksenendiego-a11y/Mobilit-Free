#!/usr/bin/env node
/* The home-screen icons (default + Settings → Look & Home → App icon alternates), drawn from
 * src/lib/app-icon-variants.js and the owner's stretching silhouette in
 * resources/icon-silhouette.png (1024x1024, black figure on transparency, padded so round and
 * adaptive masks never cut head or feet). resources/icon.png is the same art composed as the
 * default icon (black on the light #f3f8fb background).
 *
 * No sharp or resvg to install: this decodes the one source PNG itself (node:zlib inflate +
 * unfilter), averages its alpha over each output pixel (integral image), tints it per variant
 * and writes PNGs with node:zlib — the same bytes on every machine, which the test checks.
 * Written:
 *   public/app-icons/<id>.png                                 112 px preview for the settings row
 *   public/icon-180.png, public/icon-512.png                  PWA / favicon / apple-touch-icon
 *   public/badge-96.png                                       notification badge (silhouette alone)
 *   ios/.../AppIcon.appiconset + Watch AppIcon                1024 px, opaque (Apple refuses alpha)
 *   ios/.../AppIcon-<Name>.appiconset/                        1024 px alternates, opaque
 *   android/.../mipmap-<dpi>/ic_launcher{,_round,_foreground,_background}.png   default
 *   android/.../mipmap-<dpi>/ic_launcher_<id>{,_round,_foreground}.png          alternates
 *   android/.../mipmap-anydpi-v26/ic_launcher_<id>{,_round}.xml
 *   android/.../values/app_icons.xml                          adaptive background colours
 *   android/.../drawable-nodpi/ic_launcher_monochrome.png     silhouette alone, for Android 13's
 *                                                             themed icons; every adaptive icon
 *                                                             names it, the default too
 *
 * Usage: node scripts/app-icons.mjs            write everything
 *        node scripts/app-icons.mjs --check    exit 1 when a committed file differs from a fresh draw */
import { deflateSync, inflateSync } from 'node:zlib'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { APP_ICON_VARIANTS } from '../src/lib/app-icon-variants.js'

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const RES = 'android/app/src/main/res'

// Launcher icon in px per density (48 dp), and the adaptive layer (108 dp) beside it.
export const DENSITIES = { ldpi: 0.75, mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 }
export const PREVIEW = 112
export const IOS_SIZE = 1024

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))

// --- the source silhouette: decode resources/icon-silhouette.png (8-bit RGBA) once ---
let maskCache = null
export function silhouette() {
  if (maskCache) return maskCache
  const buf = readFileSync(join(ROOT, 'resources/icon-silhouette.png'))
  const width = buf.readUInt32BE(16), height = buf.readUInt32BE(20)
  const bitDepth = buf[24], colorType = buf[25]
  if (bitDepth !== 8 || colorType !== 6) throw new Error('icon-silhouette.png must be 8-bit RGBA')
  const idat = []
  for (let o = 8; o < buf.length;) {
    const len = buf.readUInt32BE(o), type = buf.toString('ascii', o + 4, o + 8)
    if (type === 'IDAT') idat.push(buf.subarray(o + 8, o + 8 + len))
    o += 12 + len
  }
  const raw = inflateSync(Buffer.concat(idat))
  const bpp = 4, stride = width * bpp
  const alpha = new Uint8Array(width * height)
  let prev = new Uint8Array(stride)
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]
    const row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1))
    const out = new Uint8Array(stride)
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? out[x - bpp] : 0, b = prev[x], c = x >= bpp ? prev[x - bpp] : 0
      let v = row[x]
      if (filter === 1) v += a
      else if (filter === 2) v += b
      else if (filter === 3) v += (a + b) >> 1
      else if (filter === 4) {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c)
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c
      } else if (filter !== 0) throw new Error(`icon-silhouette.png: PNG filter ${filter}`)
      out[x] = v & 0xff
    }
    for (let x = 0; x < width; x++) alpha[y * width + x] = out[x * bpp + 3]
    prev = out
  }
  // Integral image, so each output pixel's coverage is one box average of the source.
  const integral = new Float64Array((width + 1) * (height + 1))
  for (let y = 0; y < height; y++) {
    let run = 0
    for (let x = 0; x < width; x++) {
      run += alpha[y * width + x]
      integral[(y + 1) * (width + 1) + x + 1] = integral[y * (width + 1) + x + 1] + run
    }
  }
  maskCache = { width, height, alpha, integral }
  return maskCache
}

/** Integral image at a fractional point (bilinear), so box averages have no rounding grid. */
function integralAt(x, y) {
  const { width, height, integral } = silhouette()
  const cx = Math.max(0, Math.min(width, x)), cy = Math.max(0, Math.min(height, y))
  const x0 = Math.floor(cx), y0 = Math.floor(cy)
  const x1 = Math.min(width, x0 + 1), y1 = Math.min(height, y0 + 1)
  const fx = cx - x0, fy = cy - y0, w = width + 1
  const top = integral[y0 * w + x0] * (1 - fx) + integral[y0 * w + x1] * fx
  const bottom = integral[y1 * w + x0] * (1 - fx) + integral[y1 * w + x1] * fx
  return top * (1 - fy) + bottom * fy
}

/** Mean silhouette alpha (0..1) over a source-space rectangle; outside the canvas counts as 0. */
function coverage(x0, y0, x1, y1) {
  const sum = integralAt(x1, y1) - integralAt(x0, y1) - integralAt(x1, y0) + integralAt(x0, y0)
  return Math.max(0, Math.min(1, sum / 255 / Math.max(1, (x1 - x0) * (y1 - y0))))
}

/**
 * One icon `size` px square: the variant background, the silhouette tinted `fg` on it.
 * `round` cuts it to a circle with alpha at the edge (Android round); `transparent` leaves
 * the background out entirely (badge, themed icon); `scale` shrinks the figure toward the
 * centre (the themed icon, whose layer is not inset by the adaptive-icon XML).
 */
export function draw(v, size, { round = false, transparent = false, scale = 1 } = {}) {
  const { width } = silhouette()
  const bg = rgb(v.bg), fg = rgb(v.fg)
  const ch = round || transparent ? 4 : 3
  const out = Buffer.alloc(size * size * ch)
  const unit = width / size / scale
  const origin = width / 2 - (size / 2) * unit
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const a = coverage(origin + x * unit, origin + y * unit, origin + (x + 1) * unit, origin + (y + 1) * unit)
    const o = (y * size + x) * ch
    if (transparent) {
      out[o] = fg[0]; out[o + 1] = fg[1]; out[o + 2] = fg[2]; out[o + 3] = Math.round(255 * a)
      continue
    }
    for (let c = 0; c < 3; c++) out[o + c] = Math.round(bg[c] + (fg[c] - bg[c]) * a)
    if (round) {
      // Circle coverage by 4x4 samples, for a clean edge.
      let inside = 0
      for (let sy = 0; sy < 4; sy++) for (let sx = 0; sx < 4; sx++) {
        const dx = x + (sx + 0.5) / 4 - size / 2, dy = y + (sy + 0.5) / 4 - size / 2
        if (dx * dx + dy * dy <= (size / 2) * (size / 2)) inside++
      }
      out[o + 3] = Math.round(255 * inside / 16)
    }
  }
  return png(size, size, out, ch)
}

/** A solid square in the variant background (the default adaptive icon's background layer). */
export function drawBackground(v, size) {
  const bg = rgb(v.bg)
  const out = Buffer.alloc(size * size * 3)
  for (let i = 0; i < size * size; i++) { out[i * 3] = bg[0]; out[i * 3 + 1] = bg[1]; out[i * 3 + 2] = bg[2] }
  return png(size, size, out, 3)
}

// --- PNG, the bare minimum: IHDR, one IDAT, IEND; filter 0 on every row ---
const CRC = new Uint32Array(256).map((_, n) => {
  let c = n
  for (let i = 0; i < 8; i++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc32 = buf => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}
function png(w, h, pixels, ch) {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4)
  ihdr[8] = 8; ihdr[9] = ch === 4 ? 6 : 2   // 8 bit, RGBA or RGB
  const raw = Buffer.alloc(h * (w * ch + 1))
  for (let y = 0; y < h; y++) pixels.copy(raw, y * (w * ch + 1) + 1, y * w * ch, (y + 1) * w * ch)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))])
}

/** Width, height and whether the PNG has an alpha channel, read from its header. */
export function pngInfo(buf) {
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), alpha: buf[25] === 6 || buf[25] === 4 }
}

// The same layers as the default icon's (mipmap-anydpi-v26/ic_launcher.xml): the whole square icon
// as the foreground, inset to the 72 dp the launcher's mask shows, so every variant sits exactly
// where the original does. The colour behind it only shows where a launcher moves the layers.
const adaptive = id => `<?xml version="1.0" encoding="utf-8"?>
<!-- Written by scripts/app-icons.mjs. -->
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_${id}_background" />
    <foreground>
        <inset android:drawable="@mipmap/ic_launcher_${id}_foreground" android:inset="16.7%" />
    </foreground>
    <monochrome android:drawable="@drawable/ic_launcher_monochrome" />
</adaptive-icon>
`

const iosContents = `{
  "images" : [
    {
      "filename" : "icon-1024.png",
      "idiom" : "universal",
      "platform" : "ios",
      "size" : "1024x1024"
    }
  ],
  "info" : {
    "author" : "xcode",
    "version" : 1
  }
}
`

/** Every file this script owns, as [path relative to frontend/, () => contents]: drawn on demand. */
export function files() {
  const out = []
  const colors = []
  const def = APP_ICON_VARIANTS.find(v => v.id === 'default')
  // Default icon everywhere it lives: PWA/favicon, badge, iOS + Watch, Android mipmaps.
  out.push(['public/icon-180.png', () => draw(def, 180)])
  out.push(['public/icon-512.png', () => draw(def, 512)])
  out.push(['public/badge-96.png', () => draw(def, 96, { transparent: true })])
  out.push(['ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png', () => draw(def, IOS_SIZE)])
  out.push(['ios/App/Watch/Assets.xcassets/AppIcon.appiconset/AppIcon-1024.png', () => draw(def, IOS_SIZE)])
  for (const [dpi, f] of Object.entries(DENSITIES)) {
    out.push([`${RES}/mipmap-${dpi}/ic_launcher.png`, () => draw(def, Math.round(48 * f))])
    out.push([`${RES}/mipmap-${dpi}/ic_launcher_round.png`, () => draw(def, Math.round(48 * f), { round: true })])
    out.push([`${RES}/mipmap-${dpi}/ic_launcher_foreground.png`, () => draw(def, Math.round(108 * f))])
    out.push([`${RES}/mipmap-${dpi}/ic_launcher_background.png`, () => drawBackground(def, Math.round(108 * f))])
  }
  for (const v of APP_ICON_VARIANTS) {
    out.push([`public/app-icons/${v.id}.png`, () => draw(v, PREVIEW)])
    if (v.id === 'default') continue
    const set = `ios/App/App/Assets.xcassets/${v.ios}.appiconset`
    out.push([`${set}/Contents.json`, () => iosContents])
    out.push([`${set}/icon-1024.png`, () => draw(v, IOS_SIZE)])
    for (const [dpi, f] of Object.entries(DENSITIES)) {
      out.push([`${RES}/mipmap-${dpi}/ic_launcher_${v.id}.png`, () => draw(v, Math.round(48 * f))])
      out.push([`${RES}/mipmap-${dpi}/ic_launcher_${v.id}_round.png`, () => draw(v, Math.round(48 * f), { round: true })])
      out.push([`${RES}/mipmap-${dpi}/ic_launcher_${v.id}_foreground.png`, () => draw(v, Math.round(108 * f))])
    }
    out.push([`${RES}/mipmap-anydpi-v26/ic_launcher_${v.id}.xml`, () => adaptive(v.id)])
    out.push([`${RES}/mipmap-anydpi-v26/ic_launcher_${v.id}_round.xml`, () => adaptive(v.id)])
    colors.push(`    <color name="ic_launcher_${v.id}_background">${v.bg}</color>`)
  }
  // Android 13 themed icons: the silhouette alone in white, shrunk to the 72 dp the mask
  // shows (this layer gets no inset from the adaptive-icon XML).
  out.push([`${RES}/drawable-nodpi/ic_launcher_monochrome.png`,
    () => draw({ bg: '#000000', fg: '#ffffff' }, 432, { transparent: true, scale: 72 / 108 })])
  out.push([`${RES}/values/app_icons.xml`, () => `<?xml version="1.0" encoding="utf-8"?>
<!-- Written by scripts/app-icons.mjs: behind each alternate launcher icon. -->
<resources>
${colors.join('\n')}
</resources>
`])
  return out
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const check = process.argv.includes('--check')
  const bad = []
  for (const [rel, make] of files()) {
    const p = join(ROOT, rel)
    const body = make()
    const buf = Buffer.isBuffer(body) ? body : Buffer.from(body)
    if (check) {
      if (!existsSync(p) || !readFileSync(p).equals(buf)) bad.push(rel)
      continue
    }
    mkdirSync(dirname(p), { recursive: true })
    writeFileSync(p, buf)
  }
  if (check) {
    if (bad.length) { console.error('app icons out of date (run node scripts/app-icons.mjs):\n  ' + bad.join('\n  ')); process.exit(1) }
    console.log('app icons up to date')
  } else console.log(`app icons written (${files().length} files)`)
}
