import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const root = new URL('../../', import.meta.url).pathname
const read = p => readFileSync(join(root, p), 'utf8')

describe('installed app label', () => {
  it('is Free Mobility in every Android flavour/build type and iOS display name', () => {
    const android = [
      'android/app/src/main/res/values/strings.xml',
      'android/app/src/debug/res/values/strings.xml',
      'android/app/src/offline/res/values/strings.xml',
      'android/wear/src/main/res/values/strings.xml',
    ].map(read).join('\n')
    expect(android).toContain('<string name="app_name">Free Mobility</string>')
    expect(android).not.toMatch(/openGym (Test|Offline|Beta)/)
    expect(android).not.toContain('>openGym<')
    for (const dir of readdirSync(join(root, 'ios/App'), { withFileTypes: true })) {
      if (!dir.isDirectory()) continue
      let plist = ''
      try { plist = read(`ios/App/${dir.name}/Info.plist`) } catch { continue }
      const name = plist.match(/<key>CFBundleDisplayName<\/key>\s*<string>([^<]*)<\/string>/)?.[1]
      if (name) {
        expect(name).not.toContain('openGym')
        expect(name).not.toContain('Test')
      }
    }
    const manifest = JSON.parse(read('public/manifest.json'))
    expect(manifest.name).toBe('Free Mobility')
    expect(manifest.short_name).toBe('Free Mobility')
    expect(JSON.parse(read('capacitor.config.json')).appName).toBe('Free Mobility')
  })
})
