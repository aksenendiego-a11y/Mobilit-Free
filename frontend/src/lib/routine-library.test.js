// @vitest-environment happy-dom
import { describe, it, expect, beforeEach } from 'vitest'
import { communityEntries, routineHits, importBundle, indexUrl, _resetLibrary } from './routine-library.js'

const INDEX = { format: 'opengym-routines', version: 1, routines: [
  { id: 'community/desk-mobility', title: 'Desk mobility', author: 'Ana', goal: 'general', level: 'beginner', days: 2,
    sessions: [{ name: 'Reset', exercises: [{ id: '0256', sets: 2, reps: 10 }] }] }
] }
const fetchOk = (calls = []) => async url => { calls.push(url); return { ok: true, text: async () => JSON.stringify(INDEX) } }

describe('the routines library in the app', () => {
  beforeEach(() => { localStorage.clear(); _resetLibrary() })

  it('reads the community index once a day and keeps the good entries', async () => {
    const calls = []
    const a = await communityEntries({ url: 'https://opengym.ch/routines/index.json', fetchImpl: fetchOk(calls), now: 1000 })
    expect(a.map(e => e.id)).toEqual(['community/desk-mobility'])
    _resetLibrary()
    await communityEntries({ url: 'https://opengym.ch/routines/index.json', fetchImpl: fetchOk(calls), now: 2000 })
    expect(calls.length).toBe(1)
  })

  it('an index that is not there is no library, and no error', async () => {
    const r = await communityEntries({ url: 'https://opengym.ch/routines/index.json', fetchImpl: async () => ({ ok: false, status: 404, text: async () => '' }) })
    expect(r).toEqual([])
    expect(await communityEntries({ url: null })).toEqual([])
  })

  it('a question gets the matching built-in and community routines, compact', async () => {
    const hits = await routineHits({}, 'mobility only, no equipment', { url: 'https://x.example/i.json', fetchImpl: fetchOk() })
    expect(hits.some(h => h.id === 'starter/mobility')).toBe(true)
    expect(hits.some(h => h.id === 'community/desk-mobility')).toBe(true)
    expect(hits[0].sessions[0].ex.every(id => typeof id === 'string')).toBe(true)
  })

  it('an import is a plan bundle, and an unknown id is nothing', async () => {
    const b = await importBundle('starter/mobility', { url: null })
    expect(b.opengym_plan).toBe(1)
    expect(b.routines.length).toBe(3)
    expect(await importBundle('nope', { url: null })).toBeNull()
  })

  it('the instance decides the address, or switches it off', () => {
    // Mobilit-Free fork: no community index by default (''), so the built-in plans are the library.
    expect(indexUrl({ coach: {} })).toBe('')
    expect(indexUrl({ coach: { routinesUrl: 'https://gym.example/routines.json' } })).toBe('https://gym.example/routines.json')
    expect(indexUrl({ coach: { routinesUrl: 'off' } })).toBeNull()
    expect(indexUrl({ coach: { routinesUrl: 'http://insecure.example' } })).toBe('')
  })
})
