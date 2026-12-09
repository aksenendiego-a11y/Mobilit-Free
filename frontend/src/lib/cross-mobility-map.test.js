import { describe, expect, it } from 'vitest'
import { CROSS_MOVEMENTS, crossMovementById, crossMovementLabel, resolveCrossMovement, resolveCrossMovements, regionsForMovements } from './cross-mobility-map.js'
import { REGION_IDS } from './mobility-regions.js'

describe('cross mobility map', () => {
  it('covers the common CrossFit movements', () => {
    for (const id of ['snatch', 'clean', 'clean-jerk', 'overhead-squat', 'front-squat', 'back-squat', 'deadlift', 'pull-up', 'muscle-up', 'handstand-push-up', 'burpee', 'box-jump', 'row', 'wall-ball', 'thruster', 'kettlebell-swing', 'toes-to-bar', 'double-under', 'running', 'push-up', 'dip', 'lunge']) {
      expect(crossMovementById(id), id).not.toBeNull()
    }
  })

  it('maps every movement only to known regions', () => {
    for (const m of CROSS_MOVEMENTS) {
      expect(m.regions.length, m.id).toBeGreaterThan(0)
      for (const r of m.regions) expect(REGION_IDS, `${m.id} → ${r}`).toContain(r)
    }
  })

  it('labels movements in Portuguese for pt-BR', () => {
    expect(crossMovementLabel(crossMovementById('row'), 'pt-BR')).toBe('Remo')
    expect(crossMovementLabel(crossMovementById('row'), 'en')).toBe('Row')
  })

  it('resolves ids, names and Portuguese free text', () => {
    expect(resolveCrossMovement('snatch')?.id).toBe('snatch')
    expect(resolveCrossMovement('arranque')?.id).toBe('snatch')
    expect(resolveCrossMovement('Snatches 5x3')?.id).toBe('snatch')
    expect(resolveCrossMovement('levantamento terra')?.id).toBe('deadlift')
    expect(resolveCrossMovement('barra fixa')?.id).toBe('pull-up')
    expect(resolveCrossMovement('nada a ver com cross')?.id).toBeUndefined()
    expect(resolveCrossMovement('')).toBeNull()
  })

  it('prefers the longest keyword, so power clean is not just clean', () => {
    expect(resolveCrossMovement('power clean')?.id).toBe('power-clean')
    expect(resolveCrossMovement('hang clean')?.id).toBe('hang-clean')
  })

  it('resolves a mixed list and reports what it could not match', () => {
    const { resolved, unresolved } = resolveCrossMovements(['snatch', 'deadlift', 'snatch', 'coisa inventada'])
    expect(resolved.map(m => m.id)).toEqual(['snatch', 'deadlift'])
    expect(unresolved).toEqual(['coisa inventada'])
  })

  it('ranks regions by demand: snatch + deadlift put shoulders and hips first', () => {
    const regions = regionsForMovements([crossMovementById('snatch'), crossMovementById('deadlift')])
    expect(regions[0]).toBe('quadril')
    expect(regions).toContain('ombro')
    expect(regions).toContain('lombar')
    expect(new Set(regions).size).toBe(regions.length)
  })

  it('maps overhead squat to shoulders, wrists, ankles and hips', () => {
    const regions = regionsForMovements([crossMovementById('overhead-squat')])
    expect(regions).toEqual(expect.arrayContaining(['ombro', 'punho', 'tornozelo', 'quadril']))
  })
})
