// @vitest-environment happy-dom
//
// The mobility assessment view: the guided six-area self-test, saving a
// scored profile, and showing the latest profile with its change against
// the previous one. The scoring math itself is covered in
// mobility-assessment.test.js; this file covers the view: what it asks,
// what it saves, and what it shows.
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

const mocks = vi.hoisted(() => ({
  S: null,
  nav: vi.fn(),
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
vi.mock('react-router-dom', () => ({ useNavigate: () => mocks.nav }))

import MobilityAssessment from './MobilityAssessment.jsx'
import { createAssessment } from '../lib/mobility-assessment.js'

let root
let page
const button = label => [...page.querySelectorAll('button')].find(b => b.textContent.trim() === label)
const click = label => {
  const b = button(label)
  expect(b, `button "${label}"`).toBeTruthy()
  act(() => b.click())
}

beforeEach(() => {
  mocks.S = { mobilityAssessments: [] }
  mocks.nav.mockClear()
  update.mockClear()
  page = document.createElement('div')
  document.body.appendChild(page)
  root = createRoot(page)
  act(() => root.render(<MobilityAssessment />))
})

afterEach(() => {
  act(() => root.unmount())
  page.remove()
})

describe('MobilityAssessment view', () => {
  it('offers the assessment when none is saved yet', () => {
    expect(page.textContent).toContain('No assessment yet.')
    expect(button('Take the assessment')).toBeTruthy()
  })

  it('walks through all six tests and saves a scored profile', () => {
    click('Take the assessment')
    expect(page.textContent).toContain('Test 1 of 6')
    expect(page.textContent).toContain('Shoulders')
    for (let i = 0; i < 6; i++) {
      click('With ease')
      if (i < 5) click('Next')
    }
    expect(page.textContent).toContain('Test 6 of 6')
    expect(page.textContent).toContain('Thoracic spine')
    click('Save assessment')
    expect(mocks.S.mobilityAssessments).toHaveLength(1)
    const saved = mocks.S.mobilityAssessments[0]
    expect(saved.overall).toBe(100)
    expect(saved.scores).toEqual({ ombro: 100, overhead: 100, quadril: 100, cadeia: 100, tornozelo: 100, toracica: 100 })
    expect(saved.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('refuses to move on without answering the current test', () => {
    click('Take the assessment')
    expect(button('Next').disabled).toBe(true)
    click('With difficulty')
    expect(button('Next').disabled).toBe(false)
  })

  it('shows the latest profile, its band and the change from the previous one', () => {
    const prev = createAssessment({ ombro: 0, overhead: 50, quadril: 100, cadeia: 100, tornozelo: 50, toracica: 0 }, '2026-12-01')
    const next = createAssessment({ ombro: 50, overhead: 50, quadril: 100, cadeia: 50, tornozelo: 100, toracica: 50 }, '2026-12-08')
    mocks.S = { mobilityAssessments: [prev, next] }
    act(() => root.render(<MobilityAssessment />))
    expect(page.textContent).toContain('Your mobility profile')
    expect(page.textContent).toContain('Overall score: 67')
    expect(page.textContent).toContain('Developing')
    expect(page.textContent).toContain('Since your last assessment: +17')
    expect(page.textContent).toContain('2026-12-08')
    expect(button('Retake the assessment')).toBeTruthy()
    expect(button('Build mobility')).toBeTruthy()
    click('Build mobility')
    expect(mocks.nav).toHaveBeenCalledWith('/mobility')
  })
})
