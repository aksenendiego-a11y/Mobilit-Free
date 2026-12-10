// Free Mobility is local-only: first launch goes straight into the app, with
// no local/server choice card. Shell is not rendered in a test, so this reads
// the wiring from the source.
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

const app = readFileSync(new URL('./App.jsx', import.meta.url), 'utf8')

describe('first launch', () => {
  it('has no mobile onboarding / connection screen', () => {
    expect(app).not.toContain('MobileOnboarding')
    expect(app).not.toContain('needsMobileOnboarding')
    expect(app).toMatch(/\{!noTabs && <TabBar /)
  })
})
