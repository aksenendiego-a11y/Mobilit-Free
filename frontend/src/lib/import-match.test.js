import { describe, it, expect } from 'vitest'
import { matchExercise, matchHevyTitle, parseWorkoutCSV, detectSource, exerciseCandidates } from './import-csv.js'
import { EXIDX } from './exercises.js'

// The names other apps actually export, and the catalogue entry each has to land on.
// Everything here was reported as arriving in the app as a *custom* exercise (issue #74):
// the alias table is the intended place to fix that, so these pin it.
//
// Fork: the strength and cardio entries of the old table are gone with the exercises
// they pointed at (treadmill, cycling, elliptical, every curl, press, row and pulldown).
// What survives is foreign spellings of mobility, stretching, yoga and Pilates movements,
// each still landing on a catalogue exercise.
const MAPS = {
  'Goblet Squat': '2993',
  'Downward Dog': '3469',
  // The word-bag lands on the catalogue's own halo; Hevy's title map still sends the
  // same words to 2939 (the around-head rotation Hevy shows) — see the Hevy section.
  'Kettlebell Halo': '8331',
  'Squat Mobility': '2988',
  'Front Plank to Downward Dog': '4500',
  'Barbell Jefferson Curl': '10857',
  'Dumbbell Jefferson Curl': '7329',
}

describe('foreign exercise names resolve to the catalogue', () => {
  for (const [name, id] of Object.entries(MAPS)) {
    it(`maps "${name}" to ${id}`, () => {
      expect(matchExercise(name)).toBe(id)
      expect(EXIDX[id]).toBeTruthy()   // an alias pointing at a dropped id is worse than no alias
    })
  }

  // Equipment qualifiers must still beat the bare alias, or an import files years of
  // dumbbell work under the barbell lift.
  it('keeps the qualified variants distinct', () => {
    expect(matchExercise('Kettlebell Goblet Squat')).toBe('2993')
    expect(matchExercise('Dumbbell Goblet Squat')).toBe(null)   // only one goblet squat survives here
    expect(matchExercise('Barbell Jefferson Curl')).toBe('10857')
    expect(matchExercise('Dumbbell Jefferson Curl')).toBe('7329')
    expect(matchExercise('Squat Mobility')).toBe('2988')
    expect(matchExercise('Squat Mobility Complex')).toBe('2989')
  })

  // The word-bag is order-insensitive, which is what lets one alias cover the two ways
  // exporters write the same movement.
  it('ignores word order and case', () => {
    expect(matchExercise('Dog Facing Downward')).toBe(matchExercise('Downward Facing Dog'))
    expect(matchExercise('Dog Facing Downward')).toBe('3469')
    expect(matchExercise('DOWNWARD FACING DOG')).toBe('3469')
  })

  // Regression guard for the aliases added above: the common lifts must not have moved.
  it('leaves the established aliases alone', () => {
    expect(matchExercise('Barbell Jefferson Curl')).toBe('10857')
    expect(matchExercise('Squat Mobility')).toBe('2988')
    expect(matchExercise('Downward Facing Dog')).toBe('3469')
    expect(matchExercise('Dead Hang Stretch')).toBe('5055')
  })

  // Dropped with the fork: 'Bench Press (Smith Machine)' -> 0748, 'Overhead Press
  // (Smith Machine)' -> 0766 and 'Seated Fly (Machine)' -> 0596. No Smith-machine or
  // machine exercise survives in this catalogue, so the smith->smith rule the old test
  // pinned is unobservable here and matchExercise answers null for all of them. The
  // plural rule the same SYN table carries still is, so that is what pins it now.
  it('still reads the plural and the equipment in parentheses', () => {
    expect(matchExercise('Jefferson Curls (Dumbbell)')).toBe('7329')
    expect(matchExercise('Dumbbell Jefferson Curls')).toBe('7329')
  })

  it('still refuses to guess', () => {
    expect(matchExercise('Some Movement I Invented')).toBe(null)
    expect(matchExercise('')).toBe(null)
    // Two dead hangs and two butterfly yogas survive, so the bare name is a guess.
    expect(matchExercise('Dead Hang')).toBe(null)
    expect(matchExercise('Butterfly Yoga')).toBe(null)
  })
})

// Hevy exports no category column, so every invented exercise took the 'upper legs' default
// and a third of an imported history was attributed to the legs in the muscle map. With no
// category to read, the body part comes off the name instead.
describe('invented exercises get a body part from their name', () => {
  const HEAD = 'title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe'
  const row = name => `W,"09 Oct 2025, 19:22","09 Oct 2025, 20:22",,"${name}",,,0,normal,40,10,,,`
  const bpOf = name => {
    const r = parseWorkoutCSV([HEAD, row(name)].join('\n'), { unit: 'kg' })
    return r.customEx[0] && r.customEx[0].bp
  }

  it('reads the body part off names the catalogue does not have', () => {
    expect(bpOf('Kirk Shrug Machine Thing')).toBe('back')
    expect(bpOf('Bicep Curl Contraption')).toBe('upper arms')
    expect(bpOf('Standing Calf Thing')).toBe('lower legs')
  })

  it('no longer files everything under the legs', () => {
    expect(bpOf('Some Chest Contraption')).not.toBe('upper legs')
    expect(bpOf('Some Chest Contraption')).toBe('chest')
  })

  it('leaves a genuine leg movement on the legs', () => {
    expect(bpOf('Bulgarian Split Squat Machine v9')).toBe('upper legs')
  })

  it('still prefers an explicit category column when the file has one', () => {
    const head = 'Date,Exercise,Category,Weight,Reps'
    const r = parseWorkoutCSV([head, '2025-10-09,Some Invented Lift,Shoulders,40,10'].join('\n'), { unit: 'kg' })
    expect(r.customEx[0].bp).toBe('shoulders')
  })
})

describe('Hevy CSV uses the generated title map', () => {
  const HEVY_CSV = [
    'title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe',
    'Push,2026-08-01 10:00:00,2026-08-01 11:00:00,,Downward Dog,,,0,normal,40,10,0,,',
    'Push,2026-08-01 10:00:00,2026-08-01 11:00:00,,Kettlebell Halo,,,0,warmup,25,15,0,,',
    'Push,2026-08-01 10:00:00,2026-08-01 11:00:00,,Kettlebell Halo,,,1,normal,52,12,0,,8',
    'Push,2026-08-01 10:00:00,2026-08-01 11:00:00,,Dead Hang,,,0,normal,20,10,0,,',
  ].join('\n')

  it('detects the Hevy export dialect', () => {
    expect(detectSource(HEVY_CSV.split('\n')[0].split(','))).toBe('Hevy')
  })

  it('resolves English Hevy titles through HEVY_TITLE_MAP before the word-bag', () => {
    expect(matchHevyTitle('Downward Dog')).toBe('3469')
    expect(matchHevyTitle('Kettlebell Halo')).toBe('2939')
    expect(matchHevyTitle('Dead Hang')).toBe('5055')
    expect(matchHevyTitle('Yoga')).toBe('4867')
    // The map still wins where the word-bag cannot: a bare 'Yoga' has eleven near names
    // and no exact one, so matchExercise reads it as a guess, while the map keeps a
    // Hevy history landing on 4867.
    expect(matchExercise('Yoga')).toBe(null)
    // And the map wins where the word-bag would land somewhere else: the word-bag reads
    // 'Kettlebell Halo' as the catalogue's own half-kneeling halo, 8331.
    expect(matchExercise('Kettlebell Halo')).toBe('8331')
  })

  it('imports a Hevy CSV onto catalogue ids, not customs', () => {
    const parsed = parseWorkoutCSV(HEVY_CSV, { unit: 'kg' })
    expect(parsed.source).toBe('Hevy')
    expect(parsed.created).toBe(0)
    const ids = parsed.workouts[0].entries.map(e => e.id).sort()
    expect(ids).toEqual(['3469', '2939', '5055'].sort())
    const halo = parsed.workouts[0].entries.find(e => e.id === '2939')
    expect(halo.sets[0]).toMatchObject({ w: 25, r: 15, phase: 'warmup' })
    expect(halo.sets[1]).toMatchObject({ w: 52, r: 12, rpe: 8 })
  })
})

describe('Hevy titles land on the exercise Hevy shows', () => {
  // The pruned title map keeps four titles; every other Hevy title of the old tests
  // pointed at a strength or cardio exercise this catalogue no longer ships.
  it('keeps the four titles the pruned map still knows', () => {
    expect(matchHevyTitle('Downward Dog')).toBe('3469')
    expect(matchHevyTitle('Kettlebell Halo')).toBe('2939')
    expect(matchHevyTitle('Dead Hang')).toBe('5055')
    expect(matchHevyTitle('Yoga')).toBe('4867')
  })

  it('never guesses a title the map left out', () => {
    // matchHevyTitle is the map only: a title it does not know is null, and the CSV
    // path falls back to the word-bag instead of inventing an id.
    expect(matchHevyTitle('Downward Facing Dog')).toBe(null)
    expect(matchHevyTitle('Squat Mobility')).toBe(null)
    expect(matchHevyTitle('Plank')).toBe(null)
    expect(matchHevyTitle('Seated Leg Curl (Machine)')).toBe(null)
  })

  it('gives two titles their own match in one file', () => {
    const head = 'title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe'
    const row = title => `Push,2026-08-01 10:00:00,2026-08-01 11:00:00,,${title},,,0,normal,10,8,0,,`
    const parsed = parseWorkoutCSV([head, row('Downward Dog'), row('Kettlebell Halo')].join('\n'), { unit: 'kg' })
    expect(parsed.workouts[0].entries.map(e => e.id)).toEqual(['3469', '2939'])
  })
})

describe('exerciseCandidates: what a name could mean, for a caller that must not guess', () => {
  it('a curated alias is the answer', () => {
    expect(exerciseCandidates('Band Shoulder Pass Through')).toEqual({ id: '8365', candidates: [], kind: 'alias' })
  })
  it('a unique exact name is the answer', () => {
    expect(exerciseCandidates('Barbell Jefferson Curl')).toEqual({ id: '10857', candidates: [], kind: 'exact' })
  })
  it('a unique near name is the answer', () => {
    expect(exerciseCandidates('dumbbell curl')).toEqual({ id: '7329', candidates: [], kind: 'near' })
  })
  // Dropped: 'an exact name the catalogue spells twice' ('ez barbell spider curl' ->
  // ['0454', '1628']). No name in this catalogue is spelled twice — verified: 0
  // duplicates among the 1009 retained exercises — so the exact-multiple branch is
  // unreachable here and there is no pair left to pin it with.
  it('several equally near entries are candidates, the closest first', () => {
    // ("good morning" was the example until the 1.4.4 importers gave it a single closest
    // entry, 4604: the pvc good morning.)
    const r = exerciseCandidates('squat')
    expect(r).toMatchObject({ id: null, kind: 'near' })
    expect(r.candidates.length).toBeGreaterThan(1)
    expect(r.candidates.every(id => EXIDX[id].n.includes('squat'))).toBe(true)
  })
  it('nothing near: the entries sharing the most words, at most the limit; nothing at all for no words', () => {
    const r = exerciseCandidates('zercher frobnicate curl', 3)
    expect(r).toMatchObject({ id: null, kind: 'none' })
    expect(r.candidates.length).toBeLessThanOrEqual(3)
    expect(exerciseCandidates('  ')).toMatchObject({ id: null, candidates: [] })
  })
})

describe('Anneal CSV', () => {
  // Header and row shapes from https://anneal.fit/import/anneal-csv/ (the app's own export).
  const ANNEAL_CSV = [
    'Date,Workout,Exercise,Set,Weight_LBS,Weight_KG,Unit_Entered,Reps,Distance_m,RPE,RIR,Warmup,Notes,Logging_Mode,Weight_Entry_Unit,Weight_Entry_LBS',
    '"2026-04-01 18:30:00","Upper","Downward Facing Dog",1,135,61.23,"lbs",10,,,,"Yes",,"reps","lbs",135',
    '"2026-04-01 18:30:00","Upper","Downward Facing Dog",2,225,102.06,"lbs",5,,8,2,"No",,"reps","lbs",225',
    '"2026-04-01 18:30:00","Upper","Front Plank to Downward Dog",1,,,"lbs",60,,,,"No",,"time",,',
    '"2026-04-03 18:30:00","Lower","Squat Mobility",1,220.46,100,"kg",5,,9,1,"No",,"reps","kg",220.46',
  ].join('\n')

  it('detects the Anneal export dialect', () => {
    expect(detectSource(ANNEAL_CSV.split('\n')[0].split(','))).toBe('Anneal')
  })

  it('reads the warm-up flag, a timed set and the stored pounds', () => {
    const p = parseWorkoutCSV(ANNEAL_CSV, { unit: 'kg' })
    expect(p.source).toBe('Anneal')
    expect(p.workouts).toHaveLength(2)
    const [upper, lower] = p.workouts
    expect(upper.name).toBe('Upper')
    const dog = upper.entries.find(e => e.sets.length === 2)
    expect(dog.sets[0].phase).toBe('warmup')
    expect(dog.sets[1].w).toBeCloseTo(102.06, 2)
    expect(dog.sets[1].r).toBe(5)
    expect(dog.sets[1].rir).toBe(2)
    const plank = upper.entries.find(e => e.sets[0].sec !== undefined)
    expect(plank.sets[0].sec).toBe(60)
    // A kg-entered row still reads from Weight_LBS, so the stored value survives the round trip.
    expect(lower.entries[0].sets[0].w).toBeCloseTo(100, 1)
    expect(p.unmatchedNames).toEqual([])
  })
})
