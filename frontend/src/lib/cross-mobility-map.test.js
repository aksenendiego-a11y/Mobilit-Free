import { describe, expect, it } from 'vitest'
import { CROSS_MOVEMENTS, crossMovementById, crossMovementLabel, resolveCrossMovement, resolveCrossMovements, regionsForMovements, bestExerciseForMovement, bestExercisesForMovements } from './cross-mobility-map.js'
import { EXIDX } from './exercises.js'
import { exercisesForRegion } from './mobility-regions.js'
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
  it('covers all 126 movements of the official CrossFit movements list', () => {
    // The names as published at crossfit.com/crossfit-movements (facts, not
    // copied content). Variants that are the same movement share an entry:
    // "Wall-ball Shot" / "Wall Ball" → wall-ball, "Burpee Box Jump" →
    // burpee-box-jump-over, "Run" → running.
    const OFFICIAL = [
    "AbMat Sit-up", "Air Squat", "Back Scale", "Back Squat",
    "Barbell Front-rack Lunge", "Bench Press", "Box Jump", "Box Step-up",
    "Burpee", "Burpee Box Jump-over", "Butterfly Pull-up", "Chest-to-wall Handstand Push-up",
    "Clean", "Clean and Jerk", "Clean and Push Jerk", "Deadlift",
    "Dip", "Double-under", "Dumbbell Clean", "Dumbbell Deadlift",
    "Dumbbell Farmers Carry", "Dumbbell Front-rack Lunge", "Dumbbell Front Squat", "Dumbbell Hang Clean",
    "Dumbbell Hang Power Clean", "Dumbbell Overhead Squat", "Dumbbell Overhead Walking Lunge", "Dumbbell Power Clean",
    "Dumbbell Power Snatch", "Dumbbell Push Jerk", "Dumbbell Push Press", "Dumbbell Squat Snatch",
    "Dumbbell Thruster", "Dumbbell Turkish Get-up", "Forward Roll From Support", "Freestanding Handstand Push-up",
    "Front Scale", "Front Squat", "GHD Back Extension", "GHD Hip and Back Extension",
    "GHD Hip Extension", "GHD Sit-up", "Glide Kip", "Good Morning",
    "Handstand", "Handstand Pirouette", "Handstand Push-up Variations", "Handstand Walk",
    "Hang Clean", "Hang Clean and Push Jerk", "Hanging L-sit", "Hang Power Clean",
    "Hang Power Snatch", "Hang Snatch", "Inverted Burpee", "Kettlebell Snatch",
    "Kettlebell Swing", "Kipping Bar Muscle-up", "Kipping Chest-to-bar Pull-up", "Kipping Deficit Handstand Push-up",
    "Kipping Handstand Push-up", "Kipping Muscle-up", "Kipping Pull-up", "Kipping Toes-to-bar",
    "Legless Rope Climb", "L Pull-up", "L-sit", "L-sit on Rings",
    "L-sit Rope Climb", "L-sit to Shoulder Stand", "Medicine-ball Clean", "Modified Rope Climb",
    "Muscle Snatch", "Overhead Squat", "Power Clean", "Power Clean and Split Jerk",
    "Power Snatch", "Pull-over", "Push Jerk", "Push Press",
    "Push-up", "Ring Dip", "Ring Push-up", "Ring Row",
    "Rope Climb (Basket)", "Rope Climb (Wrapping)", "Row", "Shoot-through",
    "Shoulder Press", "Single-leg Squat (Pistol)", "Single-under", "Skin the Cat",
    "Slam Ball", "Snatch", "Snatch Balance", "Sots Press",
    "Split Clean", "Split Jerk", "Split Snatch", "Straddle Press to Handstand",
    "Strict Bar Muscle-up", "Strict Chest-to-bar Pull-up", "Strict Handstand Push-up", "Strict Knees-to-elbows",
    "Strict Muscle-up", "Strict Pull-up", "Strict Toes-to-bar", "Strict Toes-to-rings",
    "Sumo Deadlift", "Sumo Deadlift High Pull", "Swing to Backward Roll to Support", "Thruster",
    "Walking Lunge", "Wall-ball Shot", "Wall Walk", "Windshield Wiper",
    "Zercher Squat", "Run", "Bike", "Swim",
    "SkiErg", "Assault Bike", "Burpee Box Jump", "Toes-to-bar",
    "Knees-to-elbows", "Wall Ball",
    ]
    expect(OFFICIAL).toHaveLength(126)
    expect(CROSS_MOVEMENTS.length).toBe(131)
    for (const name of OFFICIAL) {
      expect(resolveCrossMovement(name), name).not.toBeNull()
    }
  })

  it('resolves the new variants and Portuguese free text', () => {
    expect(resolveCrossMovement('Wall-ball Shot')?.id).toBe('wall-ball')
    expect(resolveCrossMovement('Burpee Box Jump')?.id).toBe('burpee-box-jump-over')
    expect(resolveCrossMovement('Run')?.id).toBe('running')
    expect(resolveCrossMovement('Rope Climb (Basket)')?.id).toBe('rope-climb-basket')
    expect(resolveCrossMovement('Rope Climb (Wrapping)')?.id).toBe('rope-climb-wrapping')
    expect(resolveCrossMovement('subida na corda')?.id).toBe('rope-climb')
    expect(resolveCrossMovement('Split Jerk')?.id).toBe('split-jerk')
    expect(resolveCrossMovement('Push Jerk')?.id).toBe('push-jerk')
    expect(resolveCrossMovement('Jerk')?.id).toBe('jerk')
    expect(resolveCrossMovement('GHD Hip and Back Extension')?.id).toBe('ghd-hip-back-extension')
    expect(resolveCrossMovement('GHD Hip Extension')?.id).toBe('ghd-hip-extension')
    expect(resolveCrossMovement('supino')?.id).toBe('bench-press')
    expect(resolveCrossMovement('pistol')?.id).toBe('pistol')
    expect(resolveCrossMovement('agachamento unilateral')?.id).toBe('pistol')
    expect(resolveCrossMovement('joelhos aos cotovelos')?.id).toBe('knees-to-elbows')
    expect(resolveCrossMovement('levantamento turco')?.id).toBe('dumbbell-turkish-get-up')
    expect(resolveCrossMovement('caminhada na parede')?.id).toBe('wall-walk')
  })

  it('names one best retained mobility exercise per movement and region', () => {
    for (const m of CROSS_MOVEMENTS) {
      expect(Object.keys(m.best || {}).sort(), m.id).toEqual([...m.regions].sort())
      for (const [region, id] of Object.entries(m.best)) {
        const ex = EXIDX[id]
        expect(ex, `${m.id} → ${region} best ${id}`).toBeTruthy()
        expect(['mobility', 'stretching', 'yoga', 'pilates'], `${m.id} → ${region}`).toContain(ex.cat)
        expect(exercisesForRegion(region).some(e => e.id === id), `${m.id} → ${region} best ${id} matches the region`).toBe(true)
      }
    }
  })

  it('picks the best exercise for the movement\'s most-demanded region', () => {
    expect(bestExerciseForMovement(crossMovementById('snatch'))).toEqual({ region: 'ombro', exerciseId: '20040' })
    expect(bestExerciseForMovement(crossMovementById('deadlift'))).toEqual({ region: 'quadril', exerciseId: '20129' })
    expect(bestExerciseForMovement(crossMovementById('thruster'))).toEqual({ region: 'quadril', exerciseId: '20008' })
    expect(bestExerciseForMovement(crossMovementById('bench-press'))).toEqual({ region: 'ombro', exerciseId: '20013' })
    expect(bestExerciseForMovement(null)).toBeNull()
  })

  it('prefers the movement that demands a region most for that region\'s best exercise', () => {
    // Snatch ranks quadril 4th, deadlift ranks it 1st: the deadlift's
    // hamstring stretch wins for quadril, not the snatch's pigeon stretch.
    const best = bestExercisesForMovements([crossMovementById('snatch'), crossMovementById('deadlift')])
    expect(best.quadril).toBe('20129')
    expect(best.ombro).toBe('20040')
    expect(best.lombar).toBe('20090')
  })
})
