import { describe, expect, it } from 'vitest'
import { EXIDX } from './exercises.js'
import { REGION_IDS } from './mobility-regions.js'
import { createAssessment } from './mobility-assessment.js'
import {
  buildWeeklyPlan, isWeeklyPlan, mondayOfWeek, recentExerciseIds,
  regionSlotCounts, weeklyDayStatus,
} from './mobility-weekly.js'

const MONDAY = '2026-12-07' // a Monday
const weakHips = () => createAssessment(
  { ombro: 100, overhead: 100, quadril: 0, cadeia: 0, tornozelo: 100, toracica: 100 }, '2026-12-01')

describe('weekly mobility plan', () => {
  it('finds the Monday of a week', () => {
    expect(mondayOfWeek('2026-12-07')).toBe('2026-12-07')
    expect(mondayOfWeek('2026-12-10')).toBe('2026-12-07')
    expect(mondayOfWeek('2026-12-13')).toBe('2026-12-07') // Sunday
  })

  it('builds seg–dom with rest days where the user does not train', () => {
    const plan = buildWeeklyPlan({ weekdays: [1, 3, 5], minutes: 10, weekStartIso: MONDAY, seed: 7 })
    expect(isWeeklyPlan(plan)).toBe(true)
    expect(plan.days).toHaveLength(7)
    expect(plan.days.map(d => d.weekday)).toEqual([1, 2, 3, 4, 5, 6, 0])
    expect(plan.days.filter(d => d.rest).map(d => d.weekday)).toEqual([2, 4, 6, 0])
    for (const day of plan.days.filter(d => !d.rest)) {
      expect(day.totalSec).toBe(600)
      expect(day.items.reduce((n, i) => n + i.sec * i.sets, 0)).toBe(600)
      expect(day.items.every(i => EXIDX[i.id])).toBe(true)
    }
    for (const day of plan.days.filter(d => d.rest)) expect(day.items).toEqual([])
  })

  it('covers all eleven regions across the week without concentrating them', () => {
    const plan = buildWeeklyPlan({ weekdays: [1, 3, 5], minutes: 10, weekStartIso: MONDAY, seed: 7 })
    const regions = new Set(plan.days.flatMap(d => d.items.map(i => i.region)))
    expect([...regions].sort()).toEqual([...REGION_IDS].sort())
    // No single day carries the whole week.
    for (const day of plan.days) expect(new Set(day.items.map(i => i.region)).size).toBeLessThan(REGION_IDS.length)
  })

  it('never repeats an exercise inside the generated week', () => {
    for (const weekdays of [[1, 3, 5], [1, 2, 3, 4, 5, 6, 0], [2]]) {
      const plan = buildWeeklyPlan({ weekdays, minutes: 20, weekStartIso: MONDAY, seed: 11 })
      const ids = plan.days.flatMap(d => d.items.map(i => i.id))
      expect(new Set(ids).size).toBe(ids.length)
    }
  })

  it('gives the weakest assessed areas more of the week', () => {
    const assessment = weakHips()
    const plan = buildWeeklyPlan({ weekdays: [1, 3, 5], minutes: 10, assessment, weekStartIso: MONDAY, seed: 7 })
    expect(plan.assessmentId).toBe(assessment.id)
    const byRegion = {}
    for (const item of plan.days.flatMap(d => d.items)) byRegion[item.region] = (byRegion[item.region] || 0) + 1
    // Quadril/lombar are limited (0), ombro/tornozelo are good (100).
    expect(byRegion.quadril).toBeGreaterThan(byRegion.ombro)
    expect(byRegion.lombar).toBeGreaterThan(byRegion.tornozelo)
    // Weak areas also return on more than one day of the week.
    const hipDays = plan.days.filter(d => d.items.some(i => i.region === 'quadril')).length
    expect(hipDays).toBeGreaterThan(1)
    // A new assessment changes the next generated week.
    const improved = createAssessment(
      { ombro: 0, overhead: 0, quadril: 100, cadeia: 100, tornozelo: 100, toracica: 100 }, '2026-12-14')
    const next = buildWeeklyPlan({ weekdays: [1, 3, 5], minutes: 10, assessment: improved, weekStartIso: '2026-12-14', seed: 7 })
    const nextByRegion = {}
    for (const item of next.days.flatMap(d => d.items)) nextByRegion[item.region] = (nextByRegion[item.region] || 0) + 1
    expect(nextByRegion.ombro).toBeGreaterThan(nextByRegion.quadril)
  })

  it('allocates region slots exactly, weakest first when slots are scarce', () => {
    const counts = regionSlotCounts(30, { quadril: 3, ombro: 1 })
    expect(Object.values(counts).reduce((n, v) => n + v, 0)).toBe(30)
    expect(Math.min(...Object.values(counts))).toBeGreaterThanOrEqual(1)
    expect(counts.quadril).toBeGreaterThan(counts.ombro)
    const scarce = regionSlotCounts(3, { quadril: 3, lombar: 3, ombro: 1 })
    expect(Object.values(scarce).reduce((n, v) => n + v, 0)).toBe(3)
    expect(scarce.quadril).toBe(1)
    expect(scarce.ombro).toBe(0)
  })

  it('avoids exercises done in recent sessions while the catalogue allows', () => {
    const first = buildWeeklyPlan({ weekdays: [1, 3, 5], minutes: 10, weekStartIso: MONDAY, seed: 7 })
    const doneIds = first.days.flatMap(d => d.items.map(i => i.id))
    const workouts = [{
      id: 'w1', d: '2026-12-05',
      entries: doneIds.map(id => ({ id, sets: [{ done: true, sec: 60 }] })),
    }]
    expect(recentExerciseIds(workouts, { beforeIso: MONDAY }).size).toBe(doneIds.length)
    const next = buildWeeklyPlan({ weekdays: [1, 3, 5], minutes: 10, workouts, weekStartIso: MONDAY, seed: 7 })
    const nextIds = next.days.flatMap(d => d.items.map(i => i.id))
    expect(nextIds.some(id => doneIds.includes(id))).toBe(false)
    // An untouched plan row in history does not block its exercise.
    const untouched = [{ id: 'w2', d: '2026-12-05', entries: [{ id: doneIds[0], sets: [{ done: false }] }] }]
    expect(recentExerciseIds(untouched, { beforeIso: MONDAY }).has(doneIds[0])).toBe(false)
  })

  it('regenerating with a new seed changes the exercises, same shape', () => {
    const a = buildWeeklyPlan({ weekdays: [1, 3, 5], minutes: 10, weekStartIso: MONDAY, seed: 7 })
    const b = buildWeeklyPlan({ weekdays: [1, 3, 5], minutes: 10, weekStartIso: MONDAY, seed: 99 })
    expect(b.days.map(d => d.rest)).toEqual(a.days.map(d => d.rest))
    expect(b.days.flatMap(d => d.items.map(i => i.id)))
      .not.toEqual(a.days.flatMap(d => d.items.map(i => i.id)))
    const again = buildWeeklyPlan({ weekdays: [1, 3, 5], minutes: 10, weekStartIso: MONDAY, seed: 7 })
    expect(again.days).toEqual(a.days)
  })

  it('returns null with no training day and rejects malformed stored plans', () => {
    expect(buildWeeklyPlan({ weekdays: [], minutes: 10 })).toBeNull()
    expect(isWeeklyPlan(null)).toBe(false)
    expect(isWeeklyPlan({ kind: 'weekly', weekStartIso: MONDAY, days: [] })).toBe(false)
  })

  it('infers rest / done / today / pending / missed per day', () => {
    const plan = buildWeeklyPlan({ weekdays: [1, 3, 5], minutes: 5, weekStartIso: MONDAY, seed: 7 })
    const [mon, tue, wed, , fri] = plan.days
    expect(weeklyDayStatus(tue, [], '2026-12-09')).toBe('rest')
    expect(weeklyDayStatus(wed, [], '2026-12-09')).toBe('today')
    expect(weeklyDayStatus(fri, [], '2026-12-09')).toBe('pending')
    expect(weeklyDayStatus(mon, [], '2026-12-09')).toBe('missed')
    const workouts = [{
      id: 'w1', d: mon.dateIso,
      entries: mon.items.map(i => ({ id: i.id, sets: [{ done: true, sec: i.sec }] })),
    }]
    expect(weeklyDayStatus(mon, workouts, '2026-12-09')).toBe('done')
    // A session that barely touched the plan does not count as done.
    const partial = [{
      id: 'w2', d: mon.dateIso,
      entries: [{ id: mon.items[0].id, sets: [{ done: true, sec: 60 }] }],
    }]
    expect(weeklyDayStatus(mon, partial, '2026-12-09')).toBe('missed')
  })
})
