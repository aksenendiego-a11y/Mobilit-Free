// @vitest-environment happy-dom
//
// The "Montar mobilidade" builder view: generating a daily plan and a Cross
// plan, and saving the result as an ordinary routine (or saving and
// starting it). The plan math itself is covered in mobility-planner.test.js;
// this file covers the view: what it generates, what it saves, and what it
// refuses.
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

const mocks = vi.hoisted(() => ({
  S: null,
  nav: vi.fn(),
  startOrPreview: vi.fn(),
  params: new URLSearchParams(),
}))

const update = vi.fn(mut => {
  const next = structuredClone(mocks.S)
  mut(next)
  mocks.S = next
})

vi.mock('../store/useStore.js', () => {
  const snap = () => ({ S: mocks.S, update })
  const useStore = selector => (selector ? selector(snap()) : snap())
  useStore.getState = snap
  return { useStore }
})
vi.mock('react-router-dom', () => ({ useNavigate: () => mocks.nav, useSearchParams: () => [mocks.params] }))
vi.mock('../components/StartSheets.jsx', () => ({ startOrPreview: (...a) => mocks.startOrPreview(...a) }))

import MobilityBuilder from './MobilityBuilder.jsx'

let root
let page
const button = label => [...page.querySelectorAll('button')].find(b => b.textContent.trim() === label)
const click = label => {
  const b = button(label)
  expect(b, `button "${label}"`).toBeTruthy()
  act(() => b.click())
}

beforeEach(() => {
  mocks.S = { routines: [] }
  mocks.nav.mockClear()
  mocks.startOrPreview.mockClear()
  mocks.params = new URLSearchParams()
  update.mockClear()
  page = document.createElement('div')
  document.body.appendChild(page)
  root = createRoot(page)
  act(() => root.render(<MobilityBuilder />))
})

afterEach(() => {
  act(() => root.unmount())
  page.remove()
})

describe('MobilityBuilder view', () => {
  it('builds a daily plan from the preselected regions and saves it as a routine', () => {
    click('Build plan')
    expect(page.textContent).toContain('Your plan')
    expect(page.textContent).toContain('Hips')
    click('Save as routine')
    expect(mocks.S.routines).toHaveLength(1)
    const routine = mocks.S.routines[0]
    expect(routine.name).toBe('Mobilidade diária')
    expect(routine.ex.length).toBeGreaterThan(0)
    expect(routine.ex.every(e => e.sets === 1 && e.sec > 0)).toBe(true)
    expect(page.textContent).toContain('Open in Plan')
  })

  it('saves and starts the generated plan as a guided session', () => {
    click('Build plan')
    click('Save and start')
    expect(mocks.S.routines).toHaveLength(1)
    expect(mocks.startOrPreview).toHaveBeenCalledWith([mocks.S.routines[0].id])
  })

  it('refuses to build with no region picked', () => {
    click('Hips')
    click('Shoulders')
    click('Build plan')
    expect(page.textContent).toContain('Pick at least one region.')
    expect(page.textContent).not.toContain('Your plan')
  })

  it('builds a Cross plan from picked movements', () => {
    click('Workout of the day')
    click('Snatch')
    click('Deadlift')
    click('Build plan')
    expect(page.textContent).toContain('Your plan')
    expect(page.textContent).toContain('Hips')
    click('Save as routine')
    expect(mocks.S.routines[0].name).toBe('Mobilidade para o Cross de hoje')
  })

  it('from the WOD shortcuts shows only the Cross tab, title follows the phase', () => {
    act(() => root.unmount())
    mocks.params = new URLSearchParams('mode=cross&phase=post&from=wod')
    root = createRoot(page)
    act(() => root.render(<MobilityBuilder />))
    expect(page.querySelector('h1').textContent).toBe('After the workout')
    expect(button('Workout of the day')).toBeTruthy()
    expect(button('Daily mobility')).toBeFalsy()
    expect(button('Weekly plan')).toBeFalsy()
    // The When switch still flips pre/post, and the title follows.
    click('Before the workout')
    expect(page.querySelector('h1').textContent).toBe('Before the workout')
  })

  it('refuses to build a Cross plan with no movement picked', () => {
    click('Workout of the day')
    click('Build plan')
    expect(page.textContent).toContain('Pick at least one movement.')
  })

  it('filters the 131-movement list by search text', () => {
    click('Workout of the day')
    expect(page.textContent).toContain('Deadlift')
    const search = page.querySelector('input[placeholder="Search movements…"]')
    expect(search, 'search field').toBeTruthy()
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
    act(() => {
      setter.call(search, 'snatch')
      search.dispatchEvent(new window.Event('input', { bubbles: true }))
    })
    expect(page.textContent).toContain('Snatch')
    expect(page.textContent).not.toContain('Deadlift')
    act(() => {
      setter.call(search, 'zzzz')
      search.dispatchEvent(new window.Event('input', { bubbles: true }))
    })
    expect(page.textContent).toContain('No movement matched')
  })

  it('opens in Cross post-WOD mode from dashboard shortcut params', () => {
    act(() => root.unmount())
    mocks.params = new URLSearchParams('mode=cross&phase=post')
    root = createRoot(page)
    act(() => root.render(<MobilityBuilder />))
    expect(page.textContent).toContain('Workout movements')
    expect(button('After the workout').getAttribute('aria-selected') ?? button('After the workout').className).toBeTruthy()
  })

  it('generates a weekly plan, persists it, and shows rest days', () => {
    click('Weekly plan')
    expect(page.textContent).toContain('No weekly plan yet')
    click('Generate week')
    expect(mocks.S.mobilityWeeklyPlan?.kind).toBe('weekly')
    expect(mocks.S.mobilityWeeklyPlan.days).toHaveLength(7)
    expect(mocks.S.mobilityWeeklyPlan.days.filter(d => d.rest)).toHaveLength(4)
    expect(page.textContent).toContain('Your week')
    expect(page.textContent).toContain('Rest day')
    expect(page.textContent).toContain('Monday')
    expect(page.textContent).toContain('Sunday')
    const ids = mocks.S.mobilityWeeklyPlan.days.flatMap(d => d.items.map(i => i.id))
    expect(new Set(ids).size).toBe(ids.length)
    // The stored week is what a reopened screen shows.
    act(() => root.unmount())
    root = createRoot(page)
    act(() => root.render(<MobilityBuilder />))
    click('Weekly plan')
    expect(page.textContent).toContain('Your week')
    expect(page.textContent).not.toContain('No weekly plan yet')
  })

  it('starts and saves a weekly day as a routine, and regenerates explicitly', () => {
    click('Weekly plan')
    click('Generate week')
    const firstId = mocks.S.mobilityWeeklyPlan.id
    click('Start')
    expect(mocks.S.routines).toHaveLength(1)
    expect(mocks.S.routines[0].name).toContain('Weekly plan')
    expect(mocks.startOrPreview).toHaveBeenCalledWith([mocks.S.routines[0].id])
    click('Regenerate week')
    expect(mocks.S.mobilityWeeklyPlan.id).not.toBe(firstId)
    expect(mocks.S.mobilityWeeklyPlan.days).toHaveLength(7)
  })

  it('refuses a weekly plan with no training day picked', () => {
    click('Weekly plan')
    click('Monday')
    click('Wednesday')
    click('Friday')
    click('Generate week')
    expect(page.textContent).toContain('Pick at least one day.')
    expect(mocks.S.mobilityWeeklyPlan).toBeUndefined()
  })

  it('opens in weekly mode from the Plan shortcut params', () => {
    act(() => root.unmount())
    mocks.params = new URLSearchParams('mode=weekly')
    root = createRoot(page)
    act(() => root.render(<MobilityBuilder />))
    expect(page.textContent).toContain('Training days')
    expect(page.textContent).toContain('Generate week')
  })

  it('builds a ready-made hip plan at level 1 without an assessment and saves it', () => {
    click('Ready plans')
    expect(page.textContent).toContain('Hip mobility')
    expect(page.textContent).toContain('Ankle mobility')
    expect(page.textContent).toContain('Shoulder mobility')
    click('Build plan')
    expect(page.textContent).toContain('Your plan')
    expect(page.textContent).toContain('starts at level 1')
    expect(page.textContent).not.toContain('cossack squat')
    click('Save as routine')
    expect(mocks.S.routines).toHaveLength(1)
    expect(mocks.S.routines[0].name).toContain('Hip mobility')
    expect(mocks.S.routines[0].ex).toHaveLength(10)
  })

  it('low hip score keeps the ready-made plan at level 1, harder-today lifts one level', () => {
    act(() => root.unmount())
    mocks.S = { routines: [], mobilityAssessments: [{ id: 'a1', date: '2026-12-19', overall: 28, scores: { quadril: 28 } }] }
    root = createRoot(page)
    act(() => root.render(<MobilityBuilder />))
    click('Ready plans')
    expect(page.textContent).toContain('Your score: 28')
    click('Build plan')
    expect(page.textContent).toContain('Level set by your assessment score: 28.')
    expect(page.textContent).not.toContain('Level 2')
    expect(page.textContent).not.toContain('cossack squat')
    click('Harder today')
    expect(page.textContent).toContain('Adjusted for today')
    click('Build plan')
    expect(page.textContent).toContain('Level 2')
    expect(page.textContent).not.toContain('Level 3')
  })

  it('builds the athlete plan: diagnosis, focus on weak areas, maintenance for good ones', () => {
    act(() => root.unmount())
    mocks.S = { routines: [], mobilityAssessments: [{ id: 'a1', date: '2026-12-19', overall: 52,
      scores: { tornozelo: 45, quadril: 28, cadeia: 35, toracica: 60, ombro: 85, overhead: 79 } }] }
    root = createRoot(page)
    act(() => root.render(<MobilityBuilder />))
    click('Ready plans')
    const card = [...page.querySelectorAll('button')].find(b => b.textContent.includes('Athlete plan'))
    expect(card).toBeTruthy()
    act(() => card.click())
    expect(page.textContent).toContain('Priority — needs work')
    expect(page.textContent).toContain('Good — keep it up')
    expect(page.textContent).toContain('3 exercises')
    click('Build plan')
    expect(page.textContent).toContain('Focus on what needs work')
    expect(page.textContent).toContain('Posterior chain')
    expect(page.textContent).not.toContain('cossack squat')
    click('Save as routine')
    expect(mocks.S.routines).toHaveLength(1)
    expect(mocks.S.routines[0].name).toContain('Athlete plan')
    expect(mocks.S.routines[0].ex).toHaveLength(10)
  })
})
