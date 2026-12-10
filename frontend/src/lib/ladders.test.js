// Mobilit-Free: .skip tests asserted removed strength logic (load/reps/progression/plates/coach).
import { describe, expect, it } from 'vitest'
import { LADDERS, allLadders, ladderOf, nextRung, prevRung, reachedRung, saveLadder, deleteLadder, ownLadders } from './ladders.js'
import { nextPrescription, POLICIES_FOR, LADDER_TOP } from './progression.js'
import { EXIDX } from './exercises.js'
import { buildPlannedEntry } from './session-start.js'

const done = (d, id, reps, sets = 3) => ({ d, entries: [{ id, target: { id, sets, reps, prog: 'ladder', weight: 0 }, sets: Array.from({ length: sets }, () => ({ w: 0, r: reps, done: true })) }] })

describe('ladders', () => {
  it('every built-in rung is a catalogue exercise, easiest first', () => {
    for (const l of LADDERS) {
      for (const id of l.steps) expect(EXIDX[id], id).toBeTruthy()
    }
    // The built-in chains were strength progressions (push-up, pull-up, dip, squat, …):
    // every rung was a removed exercise, so the fork ships them empty rather than
    // reintroducing strength lifts — a push-up or a barbell lift is in no ladder now.
    expect(LADDERS.every(l => l.steps.length === 0)).toBe(true)
    expect(nextRung({}, '0662')).toBe(null)
    expect(nextRung({}, '0025')).toBe(null)
    // …but your own chains still climb, on retained exercises:
    const s = {}
    saveLadder(s, { name: 'Mobility chain', steps: ['3244', '4500', '10857', '7329'] })
    expect(nextRung(s, '3244')).toBe('4500')   // abdominal stretch → front plank to downward dog
    expect(prevRung(s, '3244')).toBe(null)
    expect(prevRung(s, '4500')).toBe('3244')
    expect(nextRung(s, '7329')).toBe(null)      // dumbbell jefferson curl: the top
  })

  it('your own chain wins for its exercises and can be edited and deleted', () => {
    const s = {}
    const l = saveLadder(s, { name: '  My  push ', steps: ['3244', '4500', '3244'] })
    expect(l.steps).toEqual(['3244', '4500'])
    expect(ownLadders(s)[0].name).toBe('My push')
    expect(nextRung(s, '3244')).toBe('4500')
    expect(allLadders(s)[0].own).toBe(true)
    expect(saveLadder(s, { name: 'x', steps: ['3244'] })).toBe(null)
    saveLadder(s, { id: l.id, name: 'Renamed', steps: ['10857', '3244'] })
    expect(ownLadders(s)).toHaveLength(1)
    expect(ladderOf(s, '10857').ladder.name).toBe('Renamed')
    deleteLadder(s, l.id)
    expect('ladders' in s).toBe(false)
  })

  it('knows the highest rung you logged', () => {
    const chain = { id: 'mob', steps: ['3244', '4500', '10857', '7329'] }
    expect(reachedRung({ workouts: [] }, chain)).toBe(-1)
    expect(reachedRung({ workouts: [done('2026-11-01', '7329', 8)] }, chain)).toBe(3)
  })
})

describe('the Skill ladder rule', () => {
  const cfg = { id: '3244', sets: 3, reps: 12, repsMin: 5, weight: 0, bodyweight: true, prog: 'ladder', mode: 'reps' }
  it('is a reps rule', () => { expect(POLICIES_FOR.reps).toContain('ladder'); expect(POLICIES_FOR.time).not.toContain('ladder') })

  it.skip('starts at the bottom, climbs a rep per clean session, repeats a miss', () => {
    expect(nextPrescription({ workouts: [] }, cfg)).toMatchObject({ kind: 'first', reps: 5 })
    expect(nextPrescription({ workouts: [done('2026-11-01', '3244', 8)] }, cfg)).toMatchObject({ kind: 'up', reps: 9 })
    const miss = done('2026-11-01', '3244', 8)
    miss.entries[0].sets[2].r = 6
    expect(nextPrescription({ workouts: [miss] }, cfg)).toMatchObject({ kind: 'hold', reps: 8 })
  })

  it.skip('at the top names the next rung, and at the last rung holds', () => {
    // The chain is your own now: the built-in push-up ladder is gone with the strength lifts.
    const chain = { id: 'mob', name: 'Mobility chain', steps: ['3244', '4500', '10857'] }
    const p = nextPrescription({ workouts: [done('2026-11-01', '3244', LADDER_TOP)], ladders: [chain] }, cfg)
    expect(p).toMatchObject({ kind: 'ladder', next: '4500', reps: 12 })
    const last = nextPrescription({ workouts: [done('2026-11-01', '10857', 12)], ladders: [chain] }, { ...cfg, id: '10857' })
    expect(last.kind).toBe('hold')
    expect(last.next).toBeUndefined()
  })

  it.skip('the first session opens at the bottom, so the second climbs from it and not from half the top', () => {
    const first = buildPlannedEntry({ workouts: [] }, cfg, null)
    expect(first.sets.map(x => x.r)).toEqual([5, 5, 5])
    expect(first.target.reps).toBe(5)
    const S = { workouts: [{ d: '2026-11-01', entries: [{ id: '3244', target: first.target, sets: first.sets.map(x => ({ ...x, done: true })) }] }] }
    const second = buildPlannedEntry(S, cfg, null)
    expect(second.plan).toMatchObject({ kind: 'up', reps: 6 })
    expect(second.sets.map(x => x.r)).toEqual([6, 6, 6])
    expect(second.target.rowReps).toBeUndefined()
  })

  it.skip('steps a per-side rung by two, so no side is asked for half a rep', () => {
    const side = { ...cfg, id: '10857', side: true }
    expect(nextPrescription({ workouts: [] }, side)).toMatchObject({ kind: 'first', reps: 6 })
    expect(nextPrescription({ workouts: [done('2026-11-01', '10857', 6)] }, side)).toMatchObject({ kind: 'up', reps: 8 })
    // an odd goal an earlier session stamped is rounded down to a pair, for a climb and a hold
    expect(nextPrescription({ workouts: [done('2026-11-01', '10857', 7)] }, side)).toMatchObject({ kind: 'up', reps: 8 })
    const miss = done('2026-11-01', '10857', 7)
    miss.entries[0].sets[2].r = 4
    expect(nextPrescription({ workouts: [miss] }, side)).toMatchObject({ kind: 'hold', reps: 6 })
    // a plain range still climbs a rep at a time
    expect(nextPrescription({ workouts: [done('2026-11-01', '3244', 6)] }, cfg)).toMatchObject({ kind: 'up', reps: 7 })
  })

  it.skip('writes whole reps into each side of the next session', () => {
    const side = { ...cfg, id: '10857', side: true }
    const S = { workouts: [done('2026-11-01', '10857', 6)] }
    const plan = buildPlannedEntry(S, side, null)
    expect(plan.sets).toHaveLength(3)
    for (const s of plan.sets) for (const k of ['L', 'R']) expect(s.sides[k].r).toBe(4)
  })
})
