import { describe, expect, it } from 'vitest'
import { CATALOGUE } from './exercises.js'
import { REGIONS, REGION_IDS, regionById, regionLabel, exercisesForRegion } from './mobility-regions.js'

describe('mobility regions', () => {
  it('lists the eleven regions the user asked for', () => {
    expect(REGION_IDS).toEqual(['quadril', 'lombar', 'escapular', 'ombro', 'punho', 'tornozelo', 'joelho', 'cotovelo', 'pescoco', 'toracica', 'panturrilha'])
    expect(REGIONS.every(r => r.pt && r.name)).toBe(true)
  })

  it('labels regions in Portuguese for pt-BR and English otherwise', () => {
    expect(regionLabel(regionById('quadril'), 'pt-BR')).toBe('Quadril')
    expect(regionLabel(regionById('quadril'), 'en')).toBe('Hips')
    expect(regionById('nope')).toBeNull()
  })

  it('has real coverage in the retained catalogue for every region', () => {
    for (const id of REGION_IDS) {
      const list = exercisesForRegion(id)
      expect(list.length, id).toBeGreaterThanOrEqual(20)
      expect(list.every(e => CATALOGUE.includes(e)), id).toBe(true)
      expect(list.every(e => ['mobility', 'stretching', 'yoga', 'pilates'].includes(e.cat)), id).toBe(true)
    }
  })

  it('returns nothing for an unknown region', () => {
    expect(exercisesForRegion('nope')).toEqual([])
  })
})
