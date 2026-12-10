import { describe, expect, it } from 'vitest'
import { CATALOGUE, EXIDX } from './exercises.js'
import { buildMobilityPlan, buildCrossPlan, planToRoutine, defaultPlanName, MOBILITY_DURATIONS, PHASE_HOLD_SEC } from './mobility-planner.js'
import { createAssessment } from './mobility-assessment.js'

describe('mobility planner', () => {
  it('offers 5/10/15/20 minutes and 30 s pre-WOD / 45 s daily holds', () => {
    expect(MOBILITY_DURATIONS).toEqual([5, 10, 15, 20])
    expect(PHASE_HOLD_SEC.pre).toBe(30)
    expect(PHASE_HOLD_SEC.daily).toBe(45)
  })

  it('builds a daily plan that fills exactly the chosen time', () => {
    const plan = buildMobilityPlan({ regions: ['quadril', 'ombro'], minutes: 10, seed: 7 })
    expect(plan.totalSec).toBe(600)
    expect(plan.items.length).toBeGreaterThanOrEqual(4)
    expect(plan.items.reduce((n, i) => n + i.sec * i.sets, 0)).toBe(plan.totalSec)
    expect(plan.items.every(i => i.sec > 0 && i.sets === 1)).toBe(true)
  })

  it('uses only retained exercises, never repeated, across the chosen regions', () => {
    const plan = buildMobilityPlan({ regions: ['quadril', 'tornozelo', 'punho'], minutes: 15, seed: 3 })
    const ids = plan.items.map(i => i.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.every(id => EXIDX[id] && CATALOGUE.includes(EXIDX[id]))).toBe(true)
    const regions = new Set(plan.items.map(i => i.region))
    expect(regions.has('quadril')).toBe(true)
    expect(regions.has('tornozelo')).toBe(true)
    expect(regions.has('punho')).toBe(true)
  })

  it('is deterministic for the same seed', () => {
    const a = buildMobilityPlan({ regions: ['ombro', 'lombar'], minutes: 10, seed: 42 })
    const b = buildMobilityPlan({ regions: ['ombro', 'lombar'], minutes: 10, seed: 42 })
    expect(a).toEqual(b)
  })

  it('scales the holds with the duration: 5 min is short, 20 min is long', () => {
    const short = buildMobilityPlan({ regions: ['quadril'], minutes: 5, seed: 1 })
    const long = buildMobilityPlan({ regions: ['quadril'], minutes: 20, seed: 1 })
    expect(short.totalSec).toBe(300)
    expect(long.totalSec).toBe(1200)
    expect(long.items[0].sec).toBeGreaterThan(short.items[0].sec)
  })

  it('returns null with no regions', () => {
    expect(buildMobilityPlan({ regions: [], minutes: 10 })).toBeNull()
    expect(buildMobilityPlan({ regions: ['nope'], minutes: 10 })).toBeNull()
  })

  it('builds a Cross plan from picked movements, pre-WOD by default', () => {
    const { plan, resolved, unresolved } = buildCrossPlan({ movements: ['snatch', 'deadlift'], minutes: 10, phase: 'pre', seed: 5 })
    expect(unresolved).toEqual([])
    expect(resolved.map(m => m.id)).toEqual(['snatch', 'deadlift'])
    expect(plan.kind).toBe('cross')
    expect(plan.phase).toBe('pre')
    expect(plan.totalSec).toBe(600)
    expect(plan.regions).toContain('quadril')
    expect(plan.regions).toContain('ombro')
  })

  it('resolves typed movements and reports the ones it cannot match', () => {
    const { plan, unresolved } = buildCrossPlan({ movements: ['arranque', 'coisa inventada'], minutes: 10, seed: 5 })
    expect(plan).not.toBeNull()
    expect(plan.movements).toEqual(['snatch'])
    expect(unresolved).toEqual(['coisa inventada'])
  })

  it('returns no plan when nothing resolves', () => {
    const { plan, unresolved } = buildCrossPlan({ movements: ['coisa inventada'], minutes: 10 })
    expect(plan).toBeNull()
    expect(unresolved).toEqual(['coisa inventada'])
  })

  it('opens each region of a Cross plan with the movement’s best exercise', () => {
    const snatch = buildCrossPlan({ movements: ['snatch'], minutes: 5, phase: 'pre', seed: 5 })
    expect(snatch.plan.items[0]).toEqual({ id: '20040', region: 'ombro', sec: 60, sets: 1 })
    expect(snatch.plan.items.map(i => i.id)).toContain('20009') // wrist circles, punho
    expect(snatch.plan.items.map(i => i.id)).toContain('20044') // ankle dorsal flexion, tornozelo
    const deadlift = buildCrossPlan({ movements: ['deadlift'], minutes: 5, phase: 'pre', seed: 5 })
    expect(deadlift.plan.items[0]).toEqual({ id: '20129', region: 'quadril', sec: 60, sets: 1 })
    expect(deadlift.plan.items.map(i => i.id)).toContain('20090') // cat stretch, lombar
    // Snatch + deadlift: quadril's best comes from the deadlift (it ranks
    // quadril first), ombro's from the snatch.
    const both = buildCrossPlan({ movements: ['snatch', 'deadlift'], minutes: 10, phase: 'pre', seed: 5 })
    expect(both.plan.items.find(i => i.region === 'quadril').id).toBe('20129')
    expect(both.plan.items.find(i => i.region === 'ombro').id).toBe('20040')
  })

  it('turns a plan into an ordinary timed routine', () => {
    const plan = buildMobilityPlan({ regions: ['ombro'], minutes: 5, seed: 9 })
    const routine = planToRoutine(plan)
    expect(routine.name).toBe('Mobilidade diária')
    expect(routine.emoji).toBeTruthy()
    expect(routine.ex.length).toBe(plan.items.length)
    expect(routine.ex.every(e => e.sets === 1 && e.sec === plan.items.find(i => i.id === e.id).sec)).toBe(true)
    expect(defaultPlanName({ kind: 'cross' })).toBe('Mobilidade para o Cross de hoje')
    expect(planToRoutine(null)).toBeNull()
  })

  it('spends more of the plan on the lowest-scored areas when an assessment is given', () => {
    const all = v => Object.fromEntries(['ombro', 'overhead', 'quadril', 'cadeia', 'tornozelo', 'toracica'].map(id => [id, v]))
    const assessment = createAssessment({ ...all(100), quadril: 0, cadeia: 0, tornozelo: 50 }, '2026-12-01')
    const plan = buildMobilityPlan({ regions: ['quadril', 'ombro'], minutes: 10, seed: 7, assessment })
    expect(plan.assessmentId).toBe(assessment.id)
    expect(plan.totalSec).toBe(600)
    const byRegion = {}
    for (const item of plan.items) byRegion[item.region] = (byRegion[item.region] || 0) + 1
    // Quadril is limited (0) and ombro is good (100): quadril gets more items, hence more time.
    expect(byRegion.quadril).toBeGreaterThan(byRegion.ombro)
    expect(byRegion.quadril).toBeGreaterThanOrEqual(2)
    // The same regions without an assessment share the time equally.
    const plain = buildMobilityPlan({ regions: ['quadril', 'ombro'], minutes: 10, seed: 7 })
    const plainByRegion = {}
    for (const item of plain.items) plainByRegion[item.region] = (plainByRegion[item.region] || 0) + 1
    expect(plainByRegion.quadril).toBe(plainByRegion.ombro)
    expect(plain.assessmentId).toBeUndefined()
  })
})
