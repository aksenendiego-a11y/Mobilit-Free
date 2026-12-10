// The loading screens show the user's own stretching-silhouette GIF on the
// light mobility background, never the old openGym dumbbell on dark and never
// the interim stick figure. Guards every surface: web boot (index.html),
// Capacitor config, Android launch theme + system splash icon, and the art
// source in resources/.
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const FRONTEND = join(dirname(fileURLToPath(import.meta.url)), '../..')
const read = p => readFileSync(join(FRONTEND, p), 'utf8')
const readBin = p => readFileSync(join(FRONTEND, p))

describe('splash / boot screen', () => {
  it('web boot shows the animated stretching GIF, with a still frame for reduced motion', () => {
    const html = read('index.html')
    const boot = html.match(/<div id="boot"[\s\S]*?<\/div>/)[0]
    expect(boot).toContain('src="splash-stretching.gif"')
    expect(boot).toContain('src="splash-stretching.png"')
    expect(html).toContain('prefers-reduced-motion')
    expect(html).toContain('#f3f8fb')
    // No dumbbell/barbell, and no interim stick-figure SVG.
    expect(html).not.toMatch(/boot-plate|boot-bar|class="db"|class="fig"|boot-sway/)
    const gif = readBin('public/splash-stretching.gif')
    expect(gif.subarray(0, 6).toString('ascii')).toBe('GIF89a')
    expect(readBin('public/splash-stretching.png').subarray(1, 4).toString('ascii')).toBe('PNG')
  })

  it('app name is Free Mobility on the displayed surfaces, package unchanged', () => {
    const config = JSON.parse(read('capacitor.config.json'))
    expect(config.appName).toBe('Free Mobility')
    expect(config.appId).toBe('com.rev.reserva.mobilityfree')
    expect(read('index.html')).toContain('<title>Free Mobility</title>')
    const manifest = JSON.parse(read('public/manifest.json'))
    expect(manifest.name).toBe('Free Mobility')
    expect(manifest.short_name).toBe('Free Mobility')
    expect(read('android/app/src/main/res/values/strings.xml')).toContain('<string name="app_name">Free Mobility</string>')
    expect(read('ios/App/App/Info.plist')).toContain('<string>Free Mobility</string>')
  })

  it('capacitor splash background is the light mobility colour', () => {
    const config = JSON.parse(read('capacitor.config.json'))
    expect(config.backgroundColor).toBe('#f3f8fb')
    expect(config.plugins.SplashScreen.backgroundColor).toBe('#f3f8fb')
  })

  it('android launch theme is light and uses the stretching splash icon', () => {
    const styles = read('android/app/src/main/res/values/styles.xml')
    expect(styles).toContain('windowSplashScreenBackground">#FFF3F8FB')
    expect(styles).toContain('@drawable/splash_icon')
    // The Android 12+ icon is a still frame of the user's GIF (native splash
    // cannot animate), not the old vector stick figure.
    expect(existsSync(join(FRONTEND, 'android/app/src/main/res/drawable/splash_icon.xml'))).toBe(false)
    const icon = readBin('android/app/src/main/res/drawable-nodpi/splash_icon.png')
    expect(icon.subarray(1, 4).toString('ascii')).toBe('PNG')
  })

  it('splash art source is the user GIF, with no orphan stick-figure SVG', () => {
    expect(existsSync(join(FRONTEND, 'resources/splash.svg'))).toBe(false)
    const gif = readBin('resources/splash-stretching.gif')
    expect(gif.subarray(0, 6).toString('ascii')).toBe('GIF89a')
    expect(gif.equals(readBin('public/splash-stretching.gif'))).toBe(true)
    expect(existsSync(join(FRONTEND, 'resources/splash-stretching-frame.png'))).toBe(true)
  })
})
