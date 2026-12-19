import { describe, expect, it } from 'vitest'
import { EXIDX } from './exercises.js'
import {
  PRESET_PLANS, presetById, presetScore, levelForScore, buildPresetPlan,
} from './mobility-presets.js'

const assessment = scores => ({ id: 'a1', scores, overall: 50 })

describe('lotus as a level-3 hip goal', () => {
  it('half lotus on wall is level 3 in the hip plan, never in a limited plan', () => {
    const hip = presetById('quadril')
    expect(hip.exercises).toContainEqual(['20124', 3])
    expect(EXIDX['20124'].n).toBe('half lotus on wall')
    const limited = buildPresetPlan({ presetId: 'quadril', minutes: 20, assessment: assessment({ quadril: 25 }) })
    expect(limited.items.map(i => i.id)).not.toContain('20124')
    const good = buildPresetPlan({ presetId: 'quadril', minutes: 20, assessment: assessment({ quadril: 85 }) })
    expect(good.items.map(i => i.id)).toContain('20124')
  })
})

describe('ready-made mobility plans', () => {
  it('offers ankle, hip and shoulder, every exercise real and graded 1–3', () => {
    expect(PRESET_PLANS.map(p => p.id)).toEqual(['tornozelo', 'quadril', 'ombro'])
    for (const preset of PRESET_PLANS) {
      const ids = preset.exercises.map(([id]) => id)
      expect(new Set(ids).size, preset.id).toBe(ids.length)
      for (const [id, level] of preset.exercises) {
        expect(EXIDX[id], `${preset.id} ${id}`).toBeTruthy()
        expect([1, 2, 3]).toContain(level)
      }
      // Each level alone can fill the longest plan's share of it.
      for (const lvl of [1, 2, 3]) {
        expect(preset.exercises.filter(([, l]) => l === lvl).length, `${preset.id} level ${lvl}`)
          .toBeGreaterThanOrEqual(5)
      }
    }
  })

  it('maps score to level on the existing bands, no score is level 1', () => {
    expect(levelForScore(null)).toBe(1)
    expect(levelForScore(undefined)).toBe(1)
    expect(levelForScore(0)).toBe(1)
    expect(levelForScore(39)).toBe(1)
    expect(levelForScore(40)).toBe(2)
    expect(levelForScore(69)).toBe(2)
    expect(levelForScore(70)).toBe(3)
    expect(levelForScore(100)).toBe(3)
  })

  it('reads the region score from its own assessment areas', () => {
    const a = assessment({ tornozelo: 28, quadril: 55, ombro: 80, overhead: 60 })
    expect(presetScore(presetById('tornozelo'), a)).toBe(28)
    expect(presetScore(presetById('quadril'), a)).toBe(55)
    expect(presetScore(presetById('ombro'), a)).toBe(70)
    expect(presetScore(presetById('quadril'), null)).toBeNull()
    expect(presetScore(presetById('quadril'), assessment({ ombro: 80 }))).toBeNull()
  })

  it('low mobility never receives a harder exercise', () => {
    for (const preset of PRESET_PLANS) {
      const area = preset.areas[0]
      const low = buildPresetPlan({ presetId: preset.id, minutes: 20, assessment: assessment({ [area]: 20 }) })
      expect(low.level).toBe(1)
      expect(low.items.every(i => i.level === 1)).toBe(true)
      const mid = buildPresetPlan({ presetId: preset.id, minutes: 10, assessment: assessment({ [area]: 55 }) })
      expect(mid.level).toBe(2)
      expect(mid.items.every(i => i.level <= 2)).toBe(true)
      expect(mid.items.some(i => i.level === 2)).toBe(true)
    }
  })

  it('without an assessment the plan starts at level 1', () => {
    const plan = buildPresetPlan({ presetId: 'quadril', minutes: 10 })
    expect(plan.score).toBeNull()
    expect(plan.level).toBe(1)
    expect(plan.items).toHaveLength(10)
    expect(plan.items.every(i => i.level === 1)).toBe(true)
    expect(plan.totalSec).toBe(600)
  })

  it('a good score climbs level 1 → 2 → 3 within the plan', () => {
    const plan = buildPresetPlan({
      presetId: 'ombro', minutes: 10,
      assessment: assessment({ ombro: 85, overhead: 79 }),
    })
    expect(plan.level).toBe(3)
    expect(plan.score).toBe(82)
    const levels = plan.items.map(i => i.level)
    expect(levels).toEqual([...levels].sort((a, b) => a - b))
    expect(levels).toContain(3)
    expect(new Set(plan.items.map(i => i.id)).size).toBe(plan.items.length)
  })

  it('fills every offered duration exactly, without repeating an exercise', () => {
    for (const preset of PRESET_PLANS) {
      for (const minutes of [5, 10, 15, 20]) {
        for (const score of [null, 20, 55, 90]) {
          const plan = buildPresetPlan({
            presetId: preset.id, minutes,
            assessment: score == null ? null : assessment({ [preset.areas[0]]: score, overhead: score }),
          })
          expect(plan.totalSec, `${preset.id} ${minutes} ${score}`).toBe(minutes * 60)
          expect(plan.items.reduce((n, i) => n + i.sec, 0)).toBe(minutes * 60)
          expect(new Set(plan.items.map(i => i.id)).size).toBe(plan.items.length)
        }
      }
    }
  })

  it('a manual override adjusts one day without changing the assessed level', () => {
    const a = assessment({ quadril: 82 })
    const lighter = buildPresetPlan({ presetId: 'quadril', minutes: 10, assessment: a, levelOverride: 1 })
    expect(lighter.level).toBe(1)
    expect(lighter.assessedLevel).toBe(3)
    expect(lighter.items.every(i => i.level === 1)).toBe(true)
    const heavier = buildPresetPlan({ presetId: 'quadril', minutes: 10, assessment: assessment({ quadril: 20 }), levelOverride: 2 })
    expect(heavier.level).toBe(2)
    expect(heavier.assessedLevel).toBe(1)
  })

  it('refuses an unknown plan', () => {
    expect(buildPresetPlan({ presetId: 'upper' })).toBeNull()
    expect(buildPresetPlan()).toBeNull()
  })
})

import { athleteDiagnosis, athleteStatus, buildAthletePlan } from './mobility-presets.js'

describe('athlete plan', () => {
  const athlete = assessment({ tornozelo: 45, quadril: 28, cadeia: 35, toracica: 60, ombro: 85, overhead: 79 })

  it('diagnoses what is good and what needs work, weakest first', () => {
    const d = athleteDiagnosis(athlete)
    expect(d.map(a => a.id)).toEqual(['quadril', 'cadeia', 'tornozelo', 'toracica', 'ombro'])
    expect(d.map(a => a.status)).toEqual(['priority', 'priority', 'improve', 'improve', 'maintain'])
    expect(d.map(a => a.level)).toEqual([1, 1, 2, 2, 3])
    expect(athleteStatus(null)).toBe('unknown')
    expect(athleteStatus(39)).toBe('priority')
    expect(athleteStatus(70)).toBe('maintain')
  })

  it('whole body with focus: weak areas get more exercises, good areas keep a dose', () => {
    const plan = buildAthletePlan({ minutes: 10, assessment: athlete })
    const byArea = Object.fromEntries(plan.diagnosis.map(a => [a.id, a.exercises]))
    expect(byArea.quadril).toBe(3)
    expect(byArea.ombro).toBe(1)
    expect(byArea.quadril).toBeGreaterThan(byArea.ombro)
    expect(Object.values(byArea).every(n => n >= 1)).toBe(true)
    expect(plan.items).toHaveLength(10)
    expect(plan.totalSec).toBe(600)
    expect(plan.focus).toEqual(['quadril', 'cadeia', 'tornozelo', 'toracica'])
  })

  it('every exercise respects its own area level', () => {
    const plan = buildAthletePlan({ minutes: 20, assessment: athlete })
    const levelOf = Object.fromEntries(plan.diagnosis.map(a => [a.id, a.level]))
    for (const item of plan.items) expect(item.level).toBeLessThanOrEqual(levelOf[item.area])
    expect(plan.items.filter(i => i.area === 'quadril').every(i => i.level === 1)).toBe(true)
    expect(new Set(plan.items.map(i => i.id)).size).toBe(plan.items.length)
    expect(plan.totalSec).toBe(1200)
  })

  it('without an assessment it is balanced, level 1, and says unknown', () => {
    const plan = buildAthletePlan({ minutes: 10 })
    expect(plan.diagnosis.every(a => a.status === 'unknown' && a.score === null)).toBe(true)
    expect(plan.diagnosis.map(a => a.exercises)).toEqual([2, 2, 2, 2, 2])
    expect(plan.items.every(i => i.level === 1)).toBe(true)
  })

  it('lighter/heavier shifts every area one level, clamped', () => {
    const heavier = buildAthletePlan({ minutes: 10, assessment: athlete, levelDelta: 1 })
    expect(heavier.items.filter(i => i.area === 'quadril').every(i => i.level <= 2)).toBe(true)
    const lighter = buildAthletePlan({ minutes: 10, assessment: athlete, levelDelta: -1 })
    expect(lighter.items.every(i => i.level <= 2)).toBe(true)
    expect(lighter.items.filter(i => i.area === 'tornozelo').every(i => i.level === 1)).toBe(true)
  })

  it('fills every offered duration exactly', () => {
    for (const minutes of [5, 10, 15, 20]) {
      const plan = buildAthletePlan({ minutes, assessment: athlete })
      expect(plan.totalSec).toBe(minutes * 60)
      expect(plan.items.reduce((n, i) => n + i.sec, 0)).toBe(minutes * 60)
      expect(new Set(plan.items.map(i => i.id)).size).toBe(plan.items.length)
    }
  })
})
