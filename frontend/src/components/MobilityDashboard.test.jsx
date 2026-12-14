// @vitest-environment happy-dom
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
const nav = vi.hoisted(() => vi.fn())
vi.mock('react-router-dom', () => ({ useNavigate: () => nav }))

import MobilityDashboard from './MobilityDashboard.jsx'
import { todayISO } from '../lib/format.js'

let root
let page
const mount = (S, props = {}) => {
  page = document.createElement('div')
  document.body.appendChild(page)
  root = createRoot(page)
  act(() => root.render(<MobilityDashboard S={S} {...props} />))
}
const clickText = text => {
  const button = [...page.querySelectorAll('button')].find(b => b.textContent.includes(text))
  expect(button, text).toBeTruthy()
  act(() => button.click())
}

afterEach(() => {
  act(() => root.unmount())
  page.remove()
  nav.mockClear()
})

describe('MobilityDashboard', () => {
  it('shows score, focus area, mobility time, today plan and shortcuts', () => {
    const onPlan = vi.fn()
    mount({
      weekStart: 1,
      mobilityAssessments: [{ date: todayISO(), overall: 67, scores: { ombro: 100, quadril: 0, tornozelo: 100 } }],
      workouts: [{ d: todayISO(), start: 0, end: 15 * 60000, entries: [{ id: '1943', sets: [{ sec: 45, done: true }] }] }],
    }, { planName: 'Mobilidade de quadril', onPlan })

    expect(page.textContent).toContain('67')
    expect(page.textContent).toContain('Hips')
    expect(page.textContent).toContain('15 min')
    expect(page.textContent).toContain('Mobilidade de quadril')

    clickText('Mobilidade de quadril')
    expect(onPlan).toHaveBeenCalledOnce()
    clickText('Before the workout')
    expect(nav).toHaveBeenCalledWith('/mobility?mode=cross&phase=pre')
    clickText('After the workout')
    expect(nav).toHaveBeenCalledWith('/mobility?mode=cross&phase=post')
    clickText('Daily mobility')
    expect(nav).toHaveBeenCalledWith('/mobility?mode=daily')
  })

  it('invites a first assessment and says when no mobility time exists yet', () => {
    mount({ weekStart: 1, mobilityAssessments: [], workouts: [] })
    expect(page.textContent).toContain('No assessment yet.')
    expect(page.textContent).toContain('No mobility time yet.')
    expect(page.textContent).toContain('Build mobility')
    expect(page.querySelectorAll('[data-icon="athleteLift"]')).toHaveLength(2)
  })
})
