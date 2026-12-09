// Mobilit-Free has no seasonal/Christmas climate: December (or any date) must not turn on a
// Christmas/Halloween theme, advent calendar, snow, festive colours or seasonal icons. The app
// always opens in the light mobility look. This guards the removal of the openGym seasonal system.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MODULE_IDS } from './modules.js'
import { APP_ICON_IDS, offeredIcons } from './app-icon-variants.js'
import { pickerChoices } from './streak-icons.js'
import { PAGES, searchSettings } from '../views/settings-pages.js'

const ctx = { user: null, mobile: false, android: false, demo: false, wakeOK: true, profiles: true, nfc: true }

describe('no seasonal theme in December', () => {
  afterEach(() => vi.useRealTimers())

  it('December activates nothing seasonal', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 14, 12)) // 14 December
    expect(MODULE_IDS).not.toContain('seasonal')
    expect(PAGES.themes).toBeUndefined()
    for (const q of ['christmas', 'advent', 'halloween', 'seasonal', 'santa', 'snow globe']) {
      expect(searchSettings(q, ctx), q).toEqual([])
    }
    expect(APP_ICON_IDS).not.toContain('christmas')
    expect(APP_ICON_IDS).not.toContain('halloween')
    expect(offeredIcons().map(v => v.id)).toEqual(APP_ICON_IDS)
    expect(pickerChoices({}, 'flame').map(c => c.v)).not.toContain('flameHat')
  })
})
