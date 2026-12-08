// Mobilit-Free fork: there is no "away from the gym" group — every starter plan is
// equipment-free already, so AWAY_PLANS is empty and every plan fits with no kit.
import { describe, expect, it } from 'vitest'
import { AWAY_PLANS, buildStarterPlan, starterPlanOptions } from './starter.js'
import { EXIDX } from './exercises.js'
import { eqAvailable } from './equipment.js'

describe('away-from-the-gym starter plans', () => {
  it('there is no away group: every plan is equipment-free already', () => {
    expect(AWAY_PLANS).toEqual([])
    expect(starterPlanOptions().map(o => o.id)).toEqual(['mobility', 'stretching', 'yoga-pilates'])
  })
  it('every plan needs no kit: nothing swapped or dropped when fitted to nothing', () => {
    for (const { id } of starterPlanOptions()) {
      const plan = buildStarterPlan(id, [])
      expect(plan.fit, id).toEqual({ swapped: 0, dropped: 0 })
      for (const r of plan.routines) for (const e of r.ex) expect(EXIDX[e.id], e.id).toBeTruthy()
      for (const r of plan.routines) for (const e of r.ex) expect(eqAvailable([], EXIDX[e.id]), EXIDX[e.id].n).toBe(true)
    }
  })
  it('plans holds as timed sets', () => {
    const hold = buildStarterPlan('stretching').routines[0].ex.find(e => e.id === '0462')
    expect(hold).toMatchObject({ mode: 'time', sec: 30 })
  })
})
