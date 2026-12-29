import { describe, expect, it } from 'vitest'
import { CATALOGUE, EXIDX } from './exercises.js'
import {
  ASSESSMENT_AREAS, ASSESSMENT_LEVELS, assessmentAreaById, assessmentDelta,
  createAssessment, latestAssessment, prioritizedRegionIds,
  regionScoresFromAssessment, regionWeightsFromAssessment, scoreAssessment,
  scoreBand, validateAssessmentAreas, ASSESSMENT_TESTS, createAssessment10,
  scoreAssessment10, scoreTestFromAngle,
} from './mobility-assessment.js'

describe('mobility assessment', () => {
  it('covers six areas, each with known regions and a retained body-weight test exercise', () => {
    expect(ASSESSMENT_AREAS.map(a => a.id)).toEqual(['ombro', 'overhead', 'quadril', 'cadeia', 'tornozelo', 'toracica'])
    expect(validateAssessmentAreas()).toEqual([])
    for (const area of ASSESSMENT_AREAS) {
      expect(area.instructionsPt.length).toBeGreaterThan(20)
      expect(area.instructions.length).toBeGreaterThan(20)
      const ex = EXIDX[area.test]
      expect(ex, `${area.id} test ${area.test}`).toBeTruthy()
      expect(CATALOGUE.includes(ex)).toBe(true)
      expect(ex.eq).toBe('body weight')
    }
  })

  it('scores on a 0/50/100 scale per area, overall as the rounded mean', () => {
    expect(ASSESSMENT_LEVELS.map(l => l.value)).toEqual([0, 50, 100])
    const all = scoreAssessment({ ombro: 100, overhead: 100, quadril: 100, cadeia: 100, tornozelo: 100, toracica: 100 })
    expect(all.overall).toBe(100)
    expect(all.answered).toBe(6)
    const mixed = scoreAssessment({ ombro: 0, overhead: 50, quadril: 100, cadeia: 100, tornozelo: 50, toracica: 0 })
    expect(mixed.scores).toEqual({ ombro: 0, overhead: 50, quadril: 100, cadeia: 100, tornozelo: 50, toracica: 0 })
    expect(mixed.overall).toBe(50)
    const odd = scoreAssessment({ ombro: 0, overhead: 0, quadril: 0, cadeia: 0, tornozelo: 0, toracica: 100 })
    expect(odd.overall).toBe(17)
  })

  it('ignores unknown areas and values, and returns null with no answers', () => {
    const scored = scoreAssessment({ ombro: 100, nope: 100, quadril: 75, cadeia: 'easy' })
    expect(scored.scores).toEqual({ ombro: 100 })
    expect(scored.overall).toBe(100)
    expect(scoreAssessment({})).toBeNull()
    expect(scoreAssessment(null)).toBeNull()
    expect(createAssessment({})).toBeNull()
  })

  it('creates a dated assessment record and finds the latest one', () => {
    const a = createAssessment({ ombro: 100, overhead: 50, quadril: 0, cadeia: 50, tornozelo: 100, toracica: 50 }, '2026-12-01')
    expect(a.date).toBe('2026-12-01')
    expect(a.overall).toBe(58)
    expect(a.id).toBeTruthy()
    const b = createAssessment({ ombro: 0, overhead: 0, quadril: 0, cadeia: 0, tornozelo: 0, toracica: 0 }, '2026-12-08')
    expect(latestAssessment([a, b])).toBe(b)
    expect(latestAssessment([b, a])).toBe(b)
    expect(latestAssessment([])).toBeNull()
    expect(latestAssessment(null)).toBeNull()
  })

  it('bands the overall score as limited, developing or good', () => {
    expect(scoreBand(0).id).toBe('limited')
    expect(scoreBand(39).id).toBe('limited')
    expect(scoreBand(40).id).toBe('developing')
    expect(scoreBand(69).id).toBe('developing')
    expect(scoreBand(70).id).toBe('good')
    expect(scoreBand(100).id).toBe('good')
    expect(scoreBand(null)).toBeNull()
  })

  it('diffs two assessments, overall and per area', () => {
    const prev = createAssessment({ ombro: 0, overhead: 50, quadril: 100, cadeia: 100, tornozelo: 50, toracica: 0 }, '2026-12-01')
    const next = createAssessment({ ombro: 50, overhead: 50, quadril: 100, cadeia: 50, tornozelo: 100, toracica: 50 }, '2026-12-08')
    const d = assessmentDelta(prev, next)
    expect(d.overall).toBe(17)
    expect(d.areas).toEqual({ ombro: 50, overhead: 0, quadril: 0, cadeia: -50, tornozelo: 50, toracica: 50 })
    expect(assessmentDelta(null, next)).toBeNull()
    expect(assessmentDelta(prev, null)).toBeNull()
  })

  it('weights regions by score: worst areas get three shares, good ones one', () => {
    const all = (v) => Object.fromEntries(ASSESSMENT_AREAS.map(a => [a.id, v]))
    const worst = createAssessment(all(0), '2026-12-01')
    const weights = regionWeightsFromAssessment(worst)
    expect(weights.quadril).toBe(3)
    expect(weights.ombro).toBe(3)
    const best = createAssessment(all(100), '2026-12-01')
    expect(regionWeightsFromAssessment(best).quadril).toBe(1)
    const mixed = createAssessment({ ...all(100), quadril: 0, tornozelo: 50 }, '2026-12-01')
    const w = regionWeightsFromAssessment(mixed)
    // Quadril is covered by the quadril area (0) and the cadeia area (100): mean 50, weight 2.
    expect(w.quadril).toBe(2)
    expect(w.tornozelo).toBe(2)
    expect(w.ombro).toBe(1)
    expect(regionWeightsFromAssessment(null).quadril).toBe(1)
    // A region covered by two areas takes their mean: ombro is in ombro (0) and overhead (100).
    const split = createAssessment({ ...all(100), ombro: 0 }, '2026-12-01')
    expect(regionScoresFromAssessment(split).ombro).toBe(50)
    expect(regionWeightsFromAssessment(split).ombro).toBe(2)
  })

  it('orders regions worst-first, keeping the given order on ties', () => {
    const a = createAssessment({ ombro: 0, overhead: 0, quadril: 100, cadeia: 100, tornozelo: 50, toracica: 50 }, '2026-12-01')
    expect(prioritizedRegionIds(a, ['quadril', 'tornozelo', 'ombro'])).toEqual(['ombro', 'tornozelo', 'quadril'])
    expect(prioritizedRegionIds(null, ['quadril', 'ombro'])).toEqual(['quadril', 'ombro'])
    expect(assessmentAreaById('quadril').pt).toBe('Quadril')
    expect(assessmentAreaById('nope')).toBeNull()
  })
})

import {
  angleBetweenOrientations, assessmentMethodLabel, createGyroAssessment,
  initialHoldState, scoreFromAngle, scoreGyroAssessment, updateHold,
} from './mobility-assessment.js'

describe('gyroscope assessment', () => {
  it('each area has a reference angle and phone-placement protocol', () => {
    expect(ASSESSMENT_AREAS.map(a => a.referenceDeg)).toEqual([170, 180, 120, 100, 40, 45])
    for (const area of ASSESSMENT_AREAS) {
      expect(area.phonePt.length).toBeGreaterThan(20)
      expect(area.avoidPt.length).toBeGreaterThan(20)
    }
  })

  it('scores angle over reference, capped at 100', () => {
    expect(scoreFromAngle('ombro', 170)).toBe(100)
    expect(scoreFromAngle('ombro', 85)).toBe(50)
    expect(scoreFromAngle('ombro', 200)).toBe(100)
    expect(scoreFromAngle('tornozelo', 20)).toBe(50)
    expect(scoreFromAngle('ombro', -5)).toBeNull()
    expect(scoreFromAngle('nope', 90)).toBeNull()
  })

  it('creates a gyro record with angles, method and overall mean', () => {
    const rec = createGyroAssessment({
      ombro: { degrees: 136, method: 'gyro' }, overhead: 180, quadril: 60,
      cadeia: 50, tornozelo: 40, toracica: 45,
    }, '2026-12-11')
    expect(rec.method).toBe('gyro')
    expect(rec.angles.ombro).toBe(136)
    expect(rec.scores).toEqual({ ombro: 80, overhead: 100, quadril: 50, cadeia: 50, tornozelo: 100, toracica: 100 })
    expect(rec.overall).toBe(80)
    // Weakest areas still drive planner weights from the same scores shape.
    expect(regionWeightsFromAssessment(rec).quadril).toBeGreaterThan(1)
  })

  it('labels simulation as simulation, never as a real measurement', () => {
    const rec = createGyroAssessment({ ombro: { degrees: 170, method: 'simulation' } })
    expect(rec.method).toBe('simulation')
    expect(assessmentMethodLabel(rec, 'pt-BR')).toContain('Simulação')
    expect(assessmentMethodLabel(createGyroAssessment({ ombro: 170 }), 'pt-BR')).toContain('giroscópio')
    expect(assessmentMethodLabel({ overall: 50 }, 'pt-BR')).toContain('manual antiga')
    expect(scoreGyroAssessment({})).toBeNull()
    expect(createGyroAssessment(null)).toBeNull()
  })

  it('measures rotation between orientations in degrees', () => {
    const start = { alpha: 0, beta: 0, gamma: 0 }
    expect(angleBetweenOrientations(start, start)).toBeCloseTo(0)
    expect(angleBetweenOrientations(start, { alpha: 0, beta: 90, gamma: 0 })).toBeCloseTo(90)
    expect(angleBetweenOrientations(start, { alpha: 0, beta: 0, gamma: 45 })).toBeCloseTo(45)
    expect(angleBetweenOrientations(start, { alpha: 40, beta: 0, gamma: 0 })).toBeCloseTo(40)
    expect(angleBetweenOrientations(start, { alpha: null, beta: null, gamma: null })).toBeNull()
  })

  it('captures the maximum after holding near it for 2 seconds', () => {
    let { state, captured } = updateHold(initialHoldState(), 120, 0)
    expect(captured).toBeNull()
    ;({ state, captured } = updateHold(state, 121, 1000))
    expect(captured).toBeNull()
    ;({ state, captured } = updateHold(state, 120, 3100))
    expect(captured).toBe(121)
    // Resting near zero never captures.
    let rest = updateHold(initialHoldState(), 2, 0)
    rest = updateHold(rest.state, 2, 5000)
    expect(rest.captured).toBeNull()
    // Dropping away from the max resets the hold.
    let drop = updateHold(initialHoldState(), 100, 0)
    drop = updateHold(drop.state, 60, 2500)
    expect(drop.captured).toBeNull()
  })

  it('never captures while the angle keeps rising slowly, only after 2 s truly still', () => {
    // Diego on a real phone (2026-12-28): "mal levantei o braço e ele
    // salvou" — a slow continuous raise must not count as holding still.
    let state = initialHoldState()
    let captured = null
    for (let i = 0; i <= 30; i += 1) {
      ;({ state, captured } = updateHold(state, 10 + i, i * 100))
      expect(captured).toBeNull()
    }
    // Now truly still at 40°: captures only once 2 s have passed.
    ;({ state, captured } = updateHold(state, 40, 4900))
    expect(captured).toBeNull()
    ;({ state, captured } = updateHold(state, 40.4, 5100))
    expect(captured).toBe(40)
  })

  it('a brief pause under 2 s followed by more movement restarts the hold', () => {
    let state = initialHoldState()
    let captured = null
    for (const [angle, now] of [[50, 0], [50, 500], [50, 1000], [58, 1200], [66, 1400], [74, 1600]]) {
      ;({ state, captured } = updateHold(state, angle, now))
      expect(captured).toBeNull()
    }
    ;({ state, captured } = updateHold(state, 74, 3500))
    expect(captured).toBeNull()
    ;({ state, captured } = updateHold(state, 74, 3700))
    expect(captured).toBe(74)
  })

  it('straddle split holds 3 s still before capturing', () => {
    let state = initialHoldState()
    let captured = null
    for (let i = 0; i <= 20; i += 1) {
      ;({ state, captured } = updateHold(state, 20 + i * 3, i * 100, { holdMs: 3000 }))
      expect(captured).toBeNull()
    }
    ;({ state, captured } = updateHold(state, 80, 4900, { holdMs: 3000 }))
    expect(captured).toBeNull()
    ;({ state, captured } = updateHold(state, 80, 5100, { holdMs: 3000 }))
    expect(captured).toBe(80)
  })
})


describe('10-test assessment', () => {
  it('walks the approved order: new leg tests, kept gyro tests, lotus and rotations', () => {
    expect(ASSESSMENT_TESTS.map(t => t.id)).toEqual([
      'standing-forward-bend', 'ombro', 'overhead', 'straddle-split', 'lotus',
      'quadril', 'freeze', 'compass', 'toracica', 'knee-to-wall',
    ])
    expect(ASSESSMENT_TESTS.filter(t => t.kind === 'slider').map(t => t.id))
      .toEqual(['standing-forward-bend', 'lotus', 'freeze', 'compass', 'knee-to-wall'])
    for (const t of ASSESSMENT_TESTS) {
      expect(EXIDX[t.photo], `${t.id} photo ${t.photo}`).toBeTruthy()
      expect(t.stepsPt.length).toBeGreaterThanOrEqual(4)
      if (t.kind === 'slider') expect(t.levels.map(l => l.score)).toEqual([0, 25, 50, 75, 100])
    }
    expect(scoreTestFromAngle('straddle-split', 60)).toBe(50)
    expect(scoreTestFromAngle('standing-forward-bend', 60)).toBeNull()
  })

  it('region score is the mean of its tests, overall the mean of regions, weakest is focus', () => {
    const scored = scoreAssessment10({
      'standing-forward-bend': { score: 25, level: 1, method: 'slider' },
      ombro: { score: 100, degrees: 170, method: 'gyro' },
      overhead: { score: 50, degrees: 90, method: 'gyro' },
      freeze: { score: 50, level: 2, method: 'slider' },
      compass: { score: 0, level: 0, method: 'slider' },
      'straddle-split': { score: 50, degrees: 60, method: 'gyro' },
      lotus: { score: 100, level: 4, method: 'slider' },
      quadril: { score: 50, degrees: 60, method: 'gyro' },
      toracica: { score: 100, degrees: 45, method: 'gyro' },
      'knee-to-wall': { score: 75, level: 3, method: 'slider' },
    })
    expect(scored.regionScores).toEqual({ ombro: 50, quadril: 67, cadeia: 25, tornozelo: 75, toracica: 100 })
    expect(scored.overall).toBe(63)
    expect(scored.weakest).toBe('cadeia')
    expect(scored.answered).toBe(10)
    const record = createAssessment10({ 'knee-to-wall': { score: 50, level: 2, method: 'slider' } }, '2026-12-20')
    expect(record.version).toBe(10)
    expect(record.regionScores).toEqual({ tornozelo: 50 })
    expect(regionScoresFromAssessment(record).tornozelo).toBe(50)
  })

  it('legacy records still score regions the old way', () => {
    const legacy = createAssessment({ ombro: 0, overhead: 50, quadril: 100, cadeia: 100, tornozelo: 50, toracica: 0 }, '2026-12-01')
    expect(regionScoresFromAssessment(legacy).ombro).toBe(25)
    expect(regionScoresFromAssessment(legacy).tornozelo).toBe(50)
  })
})
