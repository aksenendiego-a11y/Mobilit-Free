// The loading screens show the stretching silhouette on the light mobility
// background, never the old openGym dumbbell on dark. Guards every surface:
// web boot (index.html), Capacitor config, Android launch theme + system
// splash icon, and the splash art source.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const FRONTEND = join(dirname(fileURLToPath(import.meta.url)), '../..')
const read = p => readFileSync(join(FRONTEND, p), 'utf8')

describe('splash / boot screen', () => {
  it('web boot draws the stretching figure, not a barbell', () => {
    const html = read('index.html')
    const boot = html.match(/<div id="boot"[\s\S]*?<\/div>/)[0]
    expect(boot).toContain('class="fig"')
    expect(boot).toContain('#2478c8')
    expect(boot).toContain('#0e93a8')
    expect(html).not.toMatch(/boot-plate|boot-bar|class="db"/)
    expect(html).toContain('#f3f8fb')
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
    const icon = read('android/app/src/main/res/drawable/splash_icon.xml')
    expect(icon).toContain('#2478C8')
    expect(icon).toContain('#0E93A8')
  })

  it('splash art source is the original silhouette on light background', () => {
    const svg = read('resources/splash.svg')
    expect(svg).toContain('fill="#f3f8fb"')
    expect(svg).toContain('stroke="#2478c8"')
    expect(svg).toContain('stroke="#0e93a8"')
    expect(svg.toLowerCase()).not.toContain('opengym')
  })
})
