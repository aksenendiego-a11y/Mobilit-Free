import { describe, it, expect } from 'vitest'
import { accessoriesOf, exAvailable, activeProfile, benchKindOf, benchIn, withBench, profileEquipment, ACC_V, ALL_EQUIPMENT, ACCESSORIES } from './equipment.js'
import { EXDB } from './exercises-data.js'
import { benchKind, benchAllows, benchNeedOf } from '../../../api/coach/core/library.js'

// Flat vs adjustable bench (1.4.5): incline and decline work needs a bench that tilts.
// Mobilit-Free fork: none of these bench exercises is in the filtered catalogue, and
// accessoriesOf/exAvailable only read an exercise's name and equipment, so the
// fixtures are plain objects with the same names and equipment instead of
// catalogue lookups (which would return undefined).
const incline = { id: 'incline', n: 'dumbbell incline bench press', eq: 'dumbbell' }
const flat = { id: 'flat', n: 'dumbbell bench press', eq: 'dumbbell' }
const declineSitUp = { id: 'decline-sit-up', n: 'decline sit-up', eq: 'body weight' }
const inclinePushUp = { id: 'incline-push-up', n: 'incline push-up', eq: 'body weight' }
const barbellBench = { id: 'barbell-bench', n: 'barbell bench press', eq: 'barbell' }
const barbellInclineBench = { id: 'barbell-incline-bench', n: 'barbell incline bench press', eq: 'barbell' }

describe('what an exercise needs', () => {
  it('incline and decline bench work needs an adjustable bench, flat work any bench', () => {
    expect(accessoriesOf(incline)).toEqual(['bench', 'adjustable bench'])
    expect(accessoriesOf(declineSitUp)).toEqual(['bench', 'adjustable bench'])
    expect(accessoriesOf(flat)).toEqual(['bench'])
    expect(ACCESSORIES).toContain('adjustable bench')
    expect(ALL_EQUIPMENT).toContain('adjustable bench')
  })

  it('an incline push-up, a wall push-up or a pushdown needs no bench at all (they did before)', () => {
    expect(accessoriesOf(inclinePushUp)).toEqual([])
    for (const e of EXDB.filter(x => /incline|decline/.test(x.n) && /push[- ]?up|pushdown|plank|wall|box/.test(x.n) && !/\bbench\b/.test(x.n))) {
      expect(accessoriesOf(e)).not.toContain('adjustable bench')
    }
  })

  it('a machine with its own seat needs nothing', () => {
    // No retained leverage-machine exercise has 'incline' in its name, so the
    // fixture is a plain object with the same shape the test needs.
    const lever = { n: 'leverage incline chest press', eq: 'leverage machine' }
    expect(accessoriesOf(lever)).toEqual([])
  })
})

describe('the Bench switch without a profile', () => {
  it('is adjustable unless said otherwise, so nothing changes for anyone', () => {
    expect(benchKindOf({})).toBe('adjustable')
    expect(activeProfile({})).toBe(null)
    expect(exAvailable({}, incline)).toBe(true)
  })

  it('flat only keeps incline work out and flat work in', () => {
    const S = { bench: 'flat' }
    expect(benchKindOf(S)).toBe('flat')
    expect(exAvailable(S, incline)).toBe(false)
    expect(exAvailable(S, declineSitUp)).toBe(false)
    expect(exAvailable(S, flat)).toBe(true)
    expect(exAvailable(S, inclinePushUp)).toBe(true)
    expect(activeProfile(S).id).toBe('')
  })

  it('no bench keeps every bench exercise out', () => {
    const S = { bench: 'none' }
    expect(exAvailable(S, flat)).toBe(false)
    expect(exAvailable(S, incline)).toBe(false)
    expect(exAvailable(S, inclinePushUp)).toBe(true)
  })

  it('works together with "I own no dumbbells"', () => {
    const S = { bench: 'flat', dumbbells: { none: { on: true, _ts: 1 } } }
    expect(exAvailable(S, flat)).toBe(false)
    expect(exAvailable(S, barbellBench)).toBe(true)
    expect(exAvailable(S, barbellInclineBench)).toBe(false)
  })
})

describe('a gym profile says it with its own ticks', () => {
  const prof = equipment => ({ id: 'g', name: 'Home', equipment, accV: ACC_V })
  it('reads and writes the bench in its equipment list', () => {
    expect(benchIn(['dumbbell'])).toBe('none')
    expect(benchIn(['bench'])).toBe('flat')
    expect(benchIn(['bench', 'adjustable bench'])).toBe('adjustable')
    expect(withBench(['dumbbell', 'bench', 'adjustable bench'], 'flat')).toEqual(['dumbbell', 'bench'])
    expect(withBench(['dumbbell'], 'adjustable')).toEqual(['dumbbell', 'bench', 'adjustable bench'])
    expect(withBench(['dumbbell', 'bench'], 'none')).toEqual(['dumbbell'])
  })

  it('a profile saved before keeps its incline work until it is saved again', () => {
    expect(profileEquipment({ equipment: ['dumbbell', 'bench'], accV: 2 })).toContain('adjustable bench')
    expect(profileEquipment({ equipment: ['dumbbell'], accV: 2 })).not.toContain('adjustable bench')
    expect(profileEquipment({ equipment: ['dumbbell'] })).toContain('adjustable bench')
  })

  it('the filtering profile decides, over the switch', () => {
    const S = { equipFilterOn: true, activeEquipId: 'g', equipProfiles: [prof(['dumbbell', 'bench'])], bench: 'adjustable' }
    expect(benchKindOf(S)).toBe('flat')
    expect(exAvailable(S, incline)).toBe(false)
    expect(exAvailable(S, flat)).toBe(true)
  })
})

describe('the Coach reads the same bench', () => {
  it('from the switch and from the filtering profile', () => {
    expect(benchKind({})).toBe('adjustable')
    expect(benchKind({ bench: 'flat' })).toBe('flat')
    expect(benchKind({ equipFilterOn: true, activeEquipId: 'g', equipProfiles: [{ id: 'g', equipment: ['bench'], accV: 3 }] })).toBe('flat')
    expect(benchKind({ equipFilterOn: true, activeEquipId: 'g', equipProfiles: [{ id: 'g', equipment: ['bench'], accV: 2 }] })).toBe('adjustable')
  })

  it('agrees with the app on what needs a tilting bench', () => {
    for (const e of EXDB.filter(x => /incline|decline|bench/.test(x.n))) {
      const app = accessoriesOf(e)
      const coach = benchNeedOf(e.id)
      if (coach === null && !app.includes('bench')) continue
      expect(coach === 'adjustable').toBe(app.includes('adjustable bench'))
    }
    // Mobilit-Free fork: no retained exercise has 'incline' or 'decline' in its
    // name, so no retained id needs an adjustable bench in the Coach library
    // (benchNeedOf can only return 'adjustable' for one). The agreement loop
    // above still covers the retained bench exercises (1972, 4559: 'flat'), and
    // the app side of the incline case is covered by exAvailable above. Here
    // the flat/none behaviour is checked against a retained bench exercise.
    expect(benchAllows('flat', '1972')).toBe(true)
    expect(benchAllows('none', '1972')).toBe(false)
  })
})
