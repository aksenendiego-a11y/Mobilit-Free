import { describe, expect, it } from 'vitest'
import { EXIDX } from './exercises.js'
import { ALL_EQUIPMENT, eqAvailable } from './equipment.js'
import { buildStarterPlan, starterPlanDays, starterPlanOptions, starterRoutines, starterProgrammeOptions, buildStarterProgramme } from './starter.js'
import { normalizeProgramme, programmeRoutineIds } from './programmes.js'

// The approved prescription, written out again rather than imported: a test that reads the
// same table as the code would pass no matter what that table said. [weekday, name, sets].
const APPROVED = {
  mobility: [
    [1, 'Upper mobility', [['20204', 2, 30, 'time'], ['20009', 2, 30, 'time'], ['20040', 2, 30, 'time'], ['20268', 2, 30, 'time'], ['20013', 2, 30, 'time']]],
    [3, 'Lower mobility', [['20174', 2, 30, 'time'], ['20008', 2, 30, 'time'], ['20044', 2, 30, 'time'], ['20089', 2, 30, 'time'], ['20129', 2, 30, 'time']]],
    [5, 'Full-body mobility', [['20204', 2, 30, 'time'], ['20174', 2, 30, 'time'], ['20268', 2, 30, 'time'], ['20008', 2, 30, 'time'], ['20013', 2, 30, 'time'], ['20044', 2, 30, 'time']]],
  ],
  stretching: [
    [2, 'Upper stretch', [['20012', 2, 30, 'time'], ['20013', 2, 30, 'time'], ['20283', 2, 30, 'time'], ['20164', 2, 30, 'time'], ['20268', 2, 30, 'time']]],
    [4, 'Lower stretch', [['20129', 2, 30, 'time'], ['20174', 2, 30, 'time'], ['20191', 2, 30, 'time'], ['20089', 2, 30, 'time'], ['20010', 2, 30, 'time']]],
    [6, 'Full-body stretch', [['20007', 2, 30, 'time'], ['20090', 2, 30, 'time'], ['20013', 2, 30, 'time'], ['20129', 2, 30, 'time'], ['20164', 2, 30, 'time']]],
  ],
  'yoga-pilates': [
    [1, 'Yoga flow', [['20007', 2, 30, 'time'], ['20090', 2, 30, 'time'], ['20008', 2, 30, 'time'], ['20174', 2, 30, 'time'], ['20010', 2, 30, 'time'], ['20268', 2, 30, 'time']]],
    [3, 'Pilates core', [['20005', 2, 30, 'time'], ['20119', 2, 30, 'time'], ['20090', 2, 30, 'time'], ['20007', 2, 30, 'time'], ['20001', 2, 30, 'time'], ['20006', 2, 30, 'time']]],
    [5, 'Yoga restore', [['20174', 2, 30, 'time'], ['20006', 2, 30, 'time'], ['20010', 2, 30, 'time'], ['20090', 2, 30, 'time'], ['20164', 2, 30, 'time'], ['20089', 2, 30, 'time']]],
  ],
}

const shape = r => r.ex.map(e => e.mode === 'time' ? [e.id, e.sets, e.sec, 'time'] : [e.id, e.sets, e.reps])

describe('starter plan catalog', () => {
  it('offers exactly the three mobility plans, with the day count read off the schedule', () => {
    expect(starterPlanOptions()).toEqual([
      { id: 'mobility', days: 3 }, { id: 'stretching', days: 3 }, { id: 'yoga-pilates', days: 3 },
    ])
    for (const { id, days } of starterPlanOptions()) expect(starterPlanDays(id)).toHaveLength(days)
  })

  it('changes nothing for an unknown plan id', () => {
    expect(buildStarterPlan('nope')).toBeNull()
    expect(buildStarterPlan(undefined)).toBeNull()
    // A click handler wired straight to a loader would hand the event in as the plan.
    expect(buildStarterPlan({ type: 'click' })).toBeNull()
    expect(starterPlanDays('nope')).toBeNull()
  })
})

describe.each(Object.keys(APPROVED))('%s', planId => {
  const approved = APPROVED[planId]

  it('builds the approved exercises, sets and reps in order', () => {
    const { routines } = buildStarterPlan(planId)
    expect(routines.map(r => r.name)).toEqual(approved.map(([, name]) => name))
    routines.forEach((r, i) => expect(shape(r)).toEqual(approved[i][2]))
  })

  it('puts each routine on its approved weekday, by identity not position', () => {
    const { routines, schedule } = buildStarterPlan(planId)
    const nameOf = Object.fromEntries(routines.map(r => [r.id, r.name]))
    expect(schedule.map(({ day, routineId }) => [day, nameOf[routineId]]))
      .toEqual(approved.map(([day, name]) => [day, name]))
  })

  it('references only real exercises and starts every one at weight 0', () => {
    for (const r of buildStarterPlan(planId).routines) {
      for (const e of r.ex) {
        expect(EXIDX[e.id], e.id).toBeTruthy()
        expect(e.sets).toBeGreaterThan(0)
        if (e.mode === 'time') expect(e.sec).toBeGreaterThan(0)
        else expect(e.reps).toBeGreaterThan(0)
        expect(e.weight).toBe(0)
      }
    }
  })

  it('mints fresh ids and independent objects on every build', () => {
    const first = buildStarterPlan(planId)
    const second = buildStarterPlan(planId)
    const ids = first.routines.map(r => r.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(second.routines.some(r => ids.includes(r.id))).toBe(false)
    expect(first.routines[0].ex[0]).not.toBe(second.routines[0].ex[0])
    // and the static definition survives a caller mutating what it got back
    first.routines[0].ex[0].sets = 99
    expect(buildStarterPlan(planId).routines[0].ex[0].sets).toBe(approved[0][2][0][1])
  })
})

describe('starterRoutines (the demo build entry point)', () => {
  it('still returns upper, lower and full-body mobility unchanged', () => {
    const routines = starterRoutines()
    expect(routines.map(r => r.name)).toEqual(['Upper mobility', 'Lower mobility', 'Full-body mobility'])
    routines.forEach((r, i) => expect(shape(r)).toEqual(APPROVED.mobility[i][2]))
    expect(routines.map(r => r.emoji)).toEqual(['figureMobility', 'figureMobility', 'figureMobility'])
  })

  it('mints fresh ids on every invocation', () => {
    const first = starterRoutines().map(r => r.id)
    const second = starterRoutines().map(r => r.id)
    expect(new Set([...first, ...second]).size).toBe(6)
  })
})

describe('fitting a starter plan to equipment', () => {
  const ids = plan => plan.routines.flatMap(r => r.ex.map(e => e.id))

  it('changes nothing when the equipment already covers the plan', () => {
    const all = ALL_EQUIPMENT
    const fitted = buildStarterPlan('mobility', all)
    expect(fitted.routines.map(shape)).toEqual(APPROVED.mobility.map(([, , list]) => list))
    expect(fitted.fit).toEqual({ swapped: 0, dropped: 0 })
  })

  it('has no fit report when no equipment is given', () => {
    expect(buildStarterPlan('mobility').fit).toBeUndefined()
  })

  it('needs no kit at all: fitting to nothing swaps or drops nothing', () => {
    for (const { id } of starterPlanOptions()) {
      const fitted = buildStarterPlan(id, [])
      expect(fitted.fit, id).toEqual({ swapped: 0, dropped: 0 })
      expect(fitted.routines.map(shape)).toEqual(APPROVED[id].map(([, , list]) => list))
    }
  })

  it('only ever uses exercises the equipment allows (body weight is always allowed)', () => {
    for (const eq of [['dumbbell'], ['barbell', 'dumbbell'], ['band'], []]) {
      for (const { id } of starterPlanOptions()) {
        const fitted = buildStarterPlan(id, eq)
        for (const exId of ids(fitted)) expect(eqAvailable(eq, EXIDX[exId])).toBe(true)
      }
    }
  })

  it('never repeats an exercise inside one routine', () => {
    for (const eq of [['dumbbell'], ['band'], []]) {
      for (const { id } of starterPlanOptions()) {
        for (const r of buildStarterPlan(id, eq).routines) {
          const own = r.ex.map(e => e.id)
          expect(new Set(own).size).toBe(own.length)
        }
      }
    }
  })

  it('only ever uses exercises from the four mobility categories', () => {
    for (const eq of [['dumbbell'], ['band'], []]) {
      for (const { id } of starterPlanOptions()) {
        for (const exId of ids(buildStarterPlan(id, eq))) {
          expect(['mobility', 'stretching', 'yoga', 'pilates']).toContain(EXIDX[exId].cat)
        }
      }
    }
  })

  it('is deterministic', () => {
    const a = buildStarterPlan('stretching', ['dumbbell']).routines.map(shape)
    const b = buildStarterPlan('stretching', ['dumbbell']).routines.map(shape)
    expect(a).toEqual(b)
  })

  it('keeps every scheduled day pointing at a routine that exists', () => {
    const fitted = buildStarterPlan('yoga-pilates', [])
    const have = new Set(fitted.routines.map(r => r.id))
    for (const { routineId } of fitted.schedule) expect(have.has(routineId)).toBe(true)
  })
})

describe('starter programmes (#159)', () => {
  it('offers no strength programmes in the mobility fork', () => {
    expect(starterProgrammeOptions()).toEqual([])
    expect(buildStarterProgramme('nope', 'X')).toBeNull()
    expect(buildStarterProgramme('strength-4', 'X')).toBeNull()
  })
})

// #964: the catalogue could only say sets × reps, so a plank or a hang had no way in.
describe('timed exercises in a starter plan (#964)', async () => {
  const { starterEntry, buildStarterPlan: build } = await import('./starter.js')
  it('[id, sets, seconds, \'time\'] is a timed entry; three numbers stay reps', () => {
    expect(starterEntry(['0945', 2, 30, 'time'])).toMatchObject({ id: '0945', sets: 2, sec: 30, mode: 'time', weight: 0 })
    expect(starterEntry(['0945', 2, 30, 'time']).reps).toBeUndefined()
    expect(starterEntry(['0256', 2, 10])).toEqual({ id: '0256', sets: 2, reps: 10, weight: 0 })
  })
  it('a timed line keeps its seconds when a gym swaps the exercise', async () => {
    const { fitRoutines } = await import('./starter.js')
    const [[, , , list]] = fitRoutines([['k', 'K', 'x', [['0945', 2, 30, 'time'], ['0256', 2, 10]]]], ['body weight']).routines
    expect(list[0]).toEqual(['0945', 2, 30, 'time'])
  })
})
