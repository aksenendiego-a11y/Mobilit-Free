// Mobilit-Free is mobility only: no load control, repetitions, plate math, 1RM,
// load progression or Structural Balance in the user experience. The guided
// session is exercise + execution timer + YouTube search. Old strength data
// stays readable in storage/sync, but nothing offers those controls again.
import { describe, expect, it } from 'vitest'
import { MODULE_IDS, isOn } from './modules.js'
import { searchSettings } from '../views/settings-pages.js'
import { youtubeSearchUrl } from './youtube.js'

const ctx = { user: null, mobile: false, android: false, demo: false, wakeOK: true, profiles: true, nfc: true }

describe('no strength training functions', () => {
  it('strength modules are gone and cannot be switched back on', () => {
    for (const id of ['effort', 'plates', 'strength', 'coach']) {
      expect(MODULE_IDS).not.toContain(id)
      expect(isOn({ modules: { [id]: true } }, id)).toBe(false)
    }
  })

  it('settings search offers no load/reps/plate/1RM/progression rows', () => {
    const titles = q => searchSettings(q, ctx).map(h => h.title)
    for (const q of ['plates', '1RM', 'progression', 'deload', 'weight step', 'record trophies']) {
      expect(titles(q), q).not.toContain(expect.stringMatching(/plate|1RM|progression|deload|weight step|record troph/i))
    }
  })

  it('YouTube search opens an external search by exercise name', () => {
    const url = youtubeSearchUrl({ n: 'cat stretch' }, 'alongamento do gato (cat stretch)')
    expect(url).toContain('https://www.youtube.com/results?search_query=')
    expect(decodeURIComponent(url.replace(/\+/g, ' '))).toContain('alongamento do gato')
    expect(youtubeSearchUrl(null)).toBeNull()
  })
})
