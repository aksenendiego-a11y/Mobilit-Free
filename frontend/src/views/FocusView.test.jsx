// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Workout from './Workout.jsx'
import { DEF, useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'

vi.mock('../lib/sound.js', () => ({ prepareAudio: vi.fn(), beep: vi.fn(), vibrate: vi.fn(), unlock: vi.fn() }))
vi.mock('../lib/api.js', () => ({ api: vi.fn(() => Promise.resolve({})) }))

globalThis.IS_REACT_ACT_ENVIRONMENT = true
const clone = value => JSON.parse(JSON.stringify(value))
const CAT = '20090' // cat and cow, a retained mobility exercise
const PIGEON = '20174'

let root, container, sheetRoot, sheetContainer

function mount(entry, over = {}) {
  const S = clone(DEF)
  S.unit = 'lb'
  Object.assign(S, over)
  S.active = {
    id: 'focus-test', d: '2026-09-28', start: Date.now(), routineId: null,
    name: 'Focus', bw: null, cur: 0, workoutView: 'focus', entries: over.entries || [entry],
  }
  useStore.setState({ S, user: null })
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  act(() => root.render(<MemoryRouter><Workout /></MemoryRouter>))
}

// The rarely used rows sit folded under More (MenuSheet's `more`, v1.4.4): open it like a user would.
const unfold = c => { const m = c.querySelector('.menu-more'); if (m) act(() => m.click()); return c }
function openMenu() {
  act(() => container.querySelector('button[aria-label="More"]').click())
  const sheet = useUI.getState().sheets.at(-1)
  sheetContainer = document.createElement('div')
  document.body.appendChild(sheetContainer)
  sheetRoot = createRoot(sheetContainer)
  act(() => sheetRoot.render(sheet.render(() => useUI.getState().closeSheet(sheet.id))))
  return unfold(sheetContainer)
}

beforeEach(() => {
  useUI.setState({ sheets: [], toastMsg: '', timer: null, work: null })
})

afterEach(() => {
  if (sheetRoot) act(() => sheetRoot.unmount())
  if (sheetContainer) sheetContainer.remove()
  if (root) act(() => root.unmount())
  if (container) container.remove()
  sheetRoot = sheetContainer = root = container = null
  useUI.getState().stopRest()
})

describe('Focus workout view (mobility: exercise + timer only)', () => {
  it('shows the exercise and its hold timer, with no load or reps controls', () => {
    mount({ id: CAT, target: { sets: 1, sec: 30, mode: 'time' }, sets: [{ sec: 30, done: false }] })
    expect(container.querySelector('[data-testid="focus-view"]')).toBeTruthy()
    expect(container.textContent).toContain('30s hold')
    expect(container.querySelector('button[aria-label*=": Start set"]')).toBeTruthy()
    // No weightlifting inputs anywhere on the guided session.
    expect(container.querySelector('[aria-label="load"], [aria-label="reps"]')).toBeNull()
    expect(container.textContent).not.toMatch(/Load|Reps|RPE|RIR|plate/i)
  })

  it('a reps-mode entry from an old routine still gets a timer, not load/reps fields', () => {
    mount({ id: CAT, target: { sets: 1, reps: 10, weight: 20 }, sets: [{ w: 20, r: 10, done: false }] })
    expect(container.querySelector('button[aria-label*=": Start set"]')).toBeTruthy()
    expect(container.querySelector('[aria-label="load"], [aria-label="reps"]')).toBeNull()
  })

  it('offers a YouTube search for the exercise, opened only on tap', () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null)
    mount({ id: CAT, target: { sets: 1, sec: 30, mode: 'time' }, sets: [{ sec: 30, done: false }] })
    const btn = container.querySelector('button.yt-btn')
    // Only the triangle in a red circle: no visible "YouTube" word on the button.
    expect(btn.textContent).not.toContain('YouTube')
    expect(btn.getAttribute('aria-label')).toContain('Watch on YouTube')
    expect(btn).toBeTruthy()
    expect(open).not.toHaveBeenCalled()
    act(() => btn.click())
    expect(open).toHaveBeenCalledWith(expect.stringContaining('youtube.com/results?search_query='), '_blank', 'noopener,noreferrer')
    open.mockRestore()
  })

  it('offers the "My video for this exercise" space above the timer', () => {
    mount({ id: CAT, target: { sets: 1, sec: 30, mode: 'time' }, sets: [{ sec: 30, done: false }] })
    const space = container.querySelector('.my-video')
    expect(space).toBeTruthy()
    expect(space.textContent).toContain('My video for this exercise')
    expect(space.querySelector('input[type="file"][accept="video/*"]')).toBeTruthy()
    // Above the timed set (the timer), below the exercise name.
    const timed = container.querySelector('[data-testid="focus-set"]')
    expect(space.compareDocumentPosition(timed) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('completes the round and shows the next exercise', () => {
    mount(null, { entries: [
      { id: CAT, target: { sets: 1, sec: 30, mode: 'time' }, sets: [{ sec: 30, done: false }] },
      { id: PIGEON, target: { sets: 1, sec: 45, mode: 'time' }, sets: [{ sec: 45, done: false }] },
    ] })
    expect(container.querySelector('.focus-next').textContent).toContain('Next')
    act(() => container.querySelector('button[aria-label="Complete set"]').click())
    expect(useStore.getState().S.active.entries[0].sets[0].done).toBe(true)
  })

  it('the exercise menu has no strength entries', () => {
    mount({ id: CAT, target: { sets: 1, sec: 30, mode: 'time' }, sets: [{ sec: 30, done: false }] })
    const sheet = openMenu()
    expect(sheet.textContent).toContain('Watch on YouTube')
    expect(sheet.textContent).not.toMatch(/Plate|progression|Add set|warm-up|superset/i)
  })
})
