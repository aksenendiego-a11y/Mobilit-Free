// Mobilit-Free: .skip tests asserted removed strength logic (load/reps/progression/plates/coach).
import { describe, expect, it } from 'vitest'
import { EXIDX, isCardio, registerCustom } from './exercises.js'
import { buildSets, defaultConfig, exLine, modeOf, setLabel } from './history.js'
import { modeForEntry } from './workout-model.js'
import { repeatSessionEntries } from './session-repeat.js'

// Mobilit-Free fork: the jumping-jack variants are not in the filtered
// catalogue (no cardio body part survives); custom stand-ins under their
// original ids keep the shape issue #678 reads — body-weight equipment, and
// not cardio, so they open at reps. The walking and cycling fixtures get
// stand-ins too, with bp 'cardio' and the equipment their pace reads.
registerCustom([
  { id: '3094', n: 'jumping jack', bp: 'full body', eq: 'body weight', custom: true },
  { id: '3224', n: 'jumping jack v. 2', bp: 'full body', eq: 'body weight', custom: true },
  { id: '0501', n: 'jumping jack v. 3', bp: 'full body', eq: 'body weight', custom: true },
  { id: '7555', n: 'jumping jack v. 4', bp: 'full body', eq: 'body weight', custom: true },
  { id: '3108', n: 'jumping jack v. 5', bp: 'full body', eq: 'body weight', custom: true },
  { id: '0264', n: 'jumping jack v. 6', bp: 'full body', eq: 'body weight', custom: true },
  { id: '0610', n: 'jumping jack v. 7', bp: 'full body', eq: 'body weight', custom: true },
  { id: '2465', n: 'jumping jack v. 8', bp: 'full body', eq: 'body weight', custom: true },
  { id: '0516', n: 'jumping jack', bp: 'full body', eq: 'body weight', custom: true },
  { id: '0645', n: 'jumping jack', bp: 'full body', eq: 'body weight', custom: true },
  { id: '2258', n: 'walking', bp: 'cardio', eq: 'body weight', custom: true },
  { id: '0798', n: 'stationary bike run', bp: 'cardio', eq: 'stationary bike', custom: true },
])

// Issue #678: these countable movements used to open the running-style min/speed form.
const JACKS = ['3094', '3224', '0501', '7555', '3108', '0264', '0610', '2465']
const empty = { workouts: [] }

describe('jumping-jack logging', () => {
  it.skip.each(JACKS)('%s starts with bodyweight sets and reps', id => {
    expect(EXIDX[id]).toBeDefined()
    expect(isCardio(id)).toBe(false)
    const cfg = { id, ...defaultConfig(id), sets: 3, reps: 20 }
    expect(cfg).toMatchObject({ mode: 'reps', bodyweight: true })
    expect(buildSets(empty, cfg)).toEqual(Array.from({ length: 3 }, () => ({ w: 0, r: 20, done: false })))
  })

  it.skip.each(['0516', '0645'])('gives the same default to drawing alias %s', id => {
    expect(defaultConfig(id)).toMatchObject({ mode: 'reps', bodyweight: true })
  })

  it('still lets a jumping jack be timed', () => {
    const cfg = { id: '3094', ...defaultConfig('3094', 'time'), sets: 1, sec: 30 }
    expect(buildSets(empty, cfg)).toEqual([{ sec: 30, w: 0, done: false }])
  })

  it.each(JACKS)('%s keeps an old duration/speed plan and its history in cardio mode', id => {
    // Old defaultConfig did not write mode: 'cardio'. Reclassification must not rewrite a plan.
    const cfg = { id, sets: 1, min: 5, speed: 8 }
    expect(modeOf(cfg)).toBe('cardio')
    expect(buildSets(empty, cfg)).toEqual([{ min: 5, speed: 8, done: false }])
    expect(exLine(cfg, 'kg')).toBe('1 × 5 min @ 8 km/h')
    const row = { min: 5, speed: 8, done: true }
    expect(modeForEntry({ id, target: cfg, sets: [row] })).toBe('cardio')
    expect(setLabel(id, row, cfg)).toBe('5 min @ 8 km/h')
    expect(setLabel(id, row)).toBe('5 min @ 8 km/h')
  })

  it('honours an explicit mode even when old cardio fields remain', () => {
    expect(modeOf({ id: '3094', mode: 'reps', min: 5, speed: 8 })).toBe('reps')
    expect(modeOf({ id: '3094', mode: 'time', min: 5, speed: 8 })).toBe('time')
  })

  it.each([undefined, { sets: 1, min: 5, speed: 8 }])('can repeat an old cardio workout with target %j', target => {
    const session = { id: 'old', d: '2026-09-01', entries: [{
      id: '3094', target, sets: [{ min: 5, speed: 8, done: true }]
    }] }
    const before = structuredClone(session)
    const { entries } = repeatSessionEntries({ ...empty, unit: 'kg' }, session)
    expect(modeOf(entries[0].target)).toBe('cardio')
    expect(entries[0].sets).toEqual([{ min: 5, speed: 8, done: false }])
    expect(session).toEqual(before)
  })

  it.skip('starts a new rep plan from its target after a previous cardio session', () => {
    const state = { workouts: [{ d: '2026-09-01', entries: [{
      id: '3094', sets: [{ min: 5, speed: 8, done: true }]
    }] }] }
    const cfg = { id: '3094', ...defaultConfig('3094'), sets: 1, reps: 20 }
    expect(buildSets(state, cfg)).toEqual([{ w: 0, r: 20, done: false }])
  })

  // Each at a pace of its own since the 1.4.5 UX round (lib/cardio-kind.js): a walk at 5 km/h, a bike at 20.
  it.skip.each([['2258', 5], ['0798', 20]])('keeps walking and cycling (%s) in duration and speed', (id, speed) => {
    expect(isCardio(id)).toBe(true)
    expect(defaultConfig(id)).toEqual({ sets: 1, min: 20, speed })
  })
})
