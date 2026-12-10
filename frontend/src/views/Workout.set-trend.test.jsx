// Mobilit-Free: .skip tests asserted removed strength session UI.
// @vitest-environment happy-dom
// #907 in a running workout: a finished set wears a small arrow against the same set last time,
// said in words on its number button; a set not done yet and a warm-up wear none.
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Workout from './Workout.jsx'
import { DEF, useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { registerCustom } from '../lib/exercises.js'

// Mobilit-Free fork: 0025 (barbell bench press) was removed; the trend label reads the
// exercise's name, so the bench is a custom under its original id, title-cased as the label
// says it. It rides in S.customEx (see mount) because the store re-registers customs from
// there on every setState.
const BENCH_CUSTOM = { id: '0025', n: 'Barbell Bench Press', bp: 'chest', eq: 'barbell', tg: 'pectorals', custom: true }
registerCustom([BENCH_CUSTOM])

vi.mock('../lib/sound.js', () => ({ prepareAudio: vi.fn(), beep: vi.fn(), vibrate: vi.fn(), alertBuzz: vi.fn(), unlock: vi.fn(), restOver: vi.fn() }))
vi.mock('../lib/api.js', () => ({ api: vi.fn(() => Promise.resolve({})) }))
globalThis.IS_REACT_ACT_ENVIRONMENT = true
const clone = value => JSON.parse(JSON.stringify(value))
const BENCH = '0025'

let root, container
beforeEach(() => { useUI.setState({ sheets: [], toastMsg: '', timer: null, work: null }) })
afterEach(() => { if (root) act(() => root.unmount()); container?.remove(); root = container = null })

function mount(patch = {}) {
  const S = clone(DEF)
  S.customEx = [BENCH_CUSTOM]
  Object.assign(S, { unit: 'kg', workoutView: 'list' }, patch)
  S.workouts = [{ id: 'old', d: '2026-10-01', start: new Date('2026-10-01T17:00:00').getTime(), name: 'Push', entries: [
    { id: BENCH, target: { mode: 'reps', sets: 3, reps: 8 }, sets: [{ w: 77.5, r: 8, done: true }, { w: 80, r: 8, done: true }, { w: 80, r: 8, done: true }] },
  ] }]
  S.active = { id: 'a', d: '2026-10-09', start: Date.now(), routineId: null, name: 'Push', bw: null, cur: 0, workoutView: 'list', entries: [
    { id: BENCH, target: { mode: 'reps', sets: 3, reps: 8 }, sets: [
      { w: 40, r: 5, done: true, phase: 'warmup' }, { w: 80, r: 8, done: true }, { w: 80, r: 6, done: true }, { w: 80, r: 8, done: false },
    ] },
  ] }
  useStore.setState({ S, user: null })
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  act(() => root.render(<MemoryRouter><Workout /></MemoryRouter>))
}

describe('set vs last time in the workout (#907)', () => {
  it.skip('marks the finished work sets only, with a spoken label', () => {
    mount()
    const nums = [...container.querySelectorAll('.setrow .n')]
    expect(nums.map(n => n.querySelector('.settrend')?.textContent || '')).toEqual(['', '↑', '↓', ''])
    expect(nums[1].getAttribute('aria-label')).toBe('Set 1, 2.5 kg more than last time, Barbell Bench Press')
    expect(nums[2].getAttribute('aria-label')).toBe('Set 2, 2 reps fewer than last time, Barbell Bench Press')
  })
  it('the switch in Settings hides them', () => {
    mount({ setTrend: false })
    expect(container.querySelectorAll('.settrend')).toHaveLength(0)
  })
})
