import { describe, expect, it } from 'vitest'
import {
  workoutMobilitySeconds, mobilityTimeSummary, weakestAssessmentArea, formatMobilityMinutes,
} from './mobility-dashboard.js'

const EXIDX = {
  mob: { id: 'mob', cat: 'mobility' },
  str: { id: 'str', cat: 'stretching' },
  lift: { id: 'lift', cat: 'strength' },
}
const timed = (id, sec, done = true) => ({ id, sets: [{ sec, done }] })

describe('mobility dashboard time', () => {
  it('counts elapsed time for a mostly-mobility guided session', () => {
    const w = { d: '2026-12-09', start: 0, end: 12 * 60000, entries: [timed('mob', 30), timed('str', 45)] }
    expect(workoutMobilitySeconds(w, EXIDX)).toBe(720)
  })

  it('counts only finished mobility holds in a mixed session', () => {
    const w = { entries: [timed('mob', 30), timed('mob', 45, false), timed('lift', 600), timed('lift', 600)] }
    expect(workoutMobilitySeconds(w, EXIDX)).toBe(30)
  })

  it('summarizes total, week and today without counting strength-only work', () => {
    const workouts = [
      { d: '2026-12-09', start: 0, end: 10 * 60000, entries: [timed('mob', 30)] },
      { d: '2026-12-08', entries: [timed('str', 300), timed('lift', 300), timed('lift', 300)] },
      { d: '2026-11-01', entries: [timed('mob', 600), timed('lift', 600), timed('lift', 600)] },
      { d: '2026-12-09', entries: [timed('lift', 600)] },
    ]
    expect(mobilityTimeSummary(workouts, { todayIso: '2026-12-09', weekStartIso: '2026-12-07', exidx: EXIDX }))
      .toEqual({ totalSeconds: 1500, weekSeconds: 900, todaySeconds: 600, sessions: 3 })
  })

  it('finds the weakest assessed area and formats minutes compactly', () => {
    const weakest = weakestAssessmentArea({ scores: { ombro: 100, quadril: 0, tornozelo: 50 } })
    expect(weakest.area.id).toBe('quadril')
    expect(weakest.score).toBe(0)
    expect(weakestAssessmentArea(null)).toBeNull()
    expect(formatMobilityMinutes(0)).toBe('0 min')
    expect(formatMobilityMinutes(45 * 60)).toBe('45 min')
    expect(formatMobilityMinutes(80 * 60)).toBe('1 h 20 min')
  })
})
