// @vitest-environment happy-dom
//
// The mobility assessment view: the guided six-area gyroscope test, saving a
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

  const orient = (beta) => {
    const e = new window.Event('deviceorientation')
    Object.assign(e, { alpha: 0, beta, gamma: 0 })
    act(() => window.dispatchEvent(e))
  }

  it('walks through all ten tests (slider + gyroscope) and saves scores', () => {
    click('Take the assessment')
    expect(page.textContent).toContain('Test 1 of 10')
    expect(page.textContent).toContain('standing forward bend')
    for (let i = 0; i < 10; i++) {
      if (button('Insert your result')) {
        click('Insert your result')
        click('Save result')
      } else {
        orient(0)
        click('Calibrate start position')
        orient(90)
        expect(page.textContent).toContain('90°')
        click('Capture now')
      }
      click(i < 9 ? 'Next' : 'Save assessment')
    }
    expect(mocks.S.mobilityAssessments).toHaveLength(1)
    const saved = mocks.S.mobilityAssessments[0]
    expect(saved.version).toBe(10)
    expect(saved.method).toBe('mixed')
    expect(Object.keys(saved.scores)).toHaveLength(10)
    expect(saved.scores.ombro).toBe(53)
    expect(saved.scores['standing-forward-bend']).toBe(50)
    expect(saved.regionScores.cadeia).toBe(50)
    expect(saved.weakest).toBeTruthy()
    expect(page.textContent).toContain('Gyroscope + inserted result')
    expect(page.textContent).toContain('Your weakest region is')
  })

  it('falls back to labelled simulation when no sensor answers', async () => {
    vi.useFakeTimers()
    try {
      click('Take the assessment')
      click('Skip this area')
      await act(async () => { vi.advanceTimersByTime(3100) })
      expect(page.textContent).toContain('Simulation — not a real measurement')
      click('Calibrate start position')
      const slider = page.querySelector('input[type="range"]')
      expect(slider).toBeTruthy()
      act(() => {
        slider.value = '170'
        slider.dispatchEvent(new window.Event('input', { bubbles: true }))
        slider.dispatchEvent(new window.Event('change', { bubbles: true }))
      })
      click('Capture now')
      expect(page.textContent).toContain('Simulation — not a real measurement')
    } finally {
      vi.useRealTimers()
    }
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
