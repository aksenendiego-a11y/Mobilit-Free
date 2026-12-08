import { describe, expect, it, vi, afterEach } from 'vitest'
import {
  matchHevyTemplate, buildHevyExerciseMap, parseHevyWorkouts, parseHevyBodyweight,
  parseHevyRoutines, mergeHevyRoutines, localWhen, importHevyData, HevyApiError, HEVY_ID_MAP, hevySummaryCounts,
} from './import-hevy.js'
import { EXIDX } from './exercises.js'
import { mergeImport } from './import-csv.js'

// Mobilit-Free fork: the map was pruned to the four templates whose target survives in
// this catalogue (downward dog, dead hang, yoga, kettlebell halo); the elliptical, the lat
// pulldown and the ab wheel are strength/cardio and import as customs now.
const TEMPLATES = [
  {
    id: '7DA843A3', title: 'Downward Facing Dog', type: 'weight_reps',
    primary_muscle_group: 'hamstrings', secondary_muscle_groups: [], equipment: 'bodyweight', is_custom: false,
  },
  {
    id: 'B9380898', title: 'Dead Hang', type: 'duration',
    primary_muscle_group: 'lats', secondary_muscle_groups: [], equipment: 'bodyweight', is_custom: false,
  },
  {
    id: 'DEADBEEF', title: 'My Invented Landmine Twist', type: 'weight_reps',
    primary_muscle_group: 'abdominals', secondary_muscle_groups: [], equipment: 'other', is_custom: true,
  },
]

const WORKOUT = {
  id: 'w1',
  title: 'Oberkörper 2',
  start_time: '2026-08-25T10:10:24+00:00',
  end_time: '2026-08-25T11:10:08+00:00',
  exercises: [
    {
      index: 0,
      title: 'Herabschauender Hund', // localized — must NOT drive the match
      exercise_template_id: '7DA843A3',
      sets: [
        { index: 0, type: 'warmup', weight_kg: 25, reps: 15, distance_meters: null, duration_seconds: null, rpe: null },
        { index: 1, type: 'normal', weight_kg: 52, reps: 15, distance_meters: null, duration_seconds: null, rpe: 8 },
        { index: 2, type: 'normal', weight_kg: 52, reps: 10, distance_meters: null, duration_seconds: null, rpe: null },
      ],
    },
    {
      index: 1,
      title: 'Toter Hang',
      exercise_template_id: 'B9380898',
      sets: [{
        index: 0, type: 'normal', weight_kg: null, reps: null,
        distance_meters: null, duration_seconds: 180, rpe: null,
      }],
    },
    {
      index: 2,
      title: 'Meine Eigenkreation',
      exercise_template_id: 'DEADBEEF',
      sets: [
        { index: 0, type: 'normal', weight_kg: 20, reps: 12, distance_meters: null, duration_seconds: null, rpe: null },
      ],
    },
  ],
}

describe('HEVY_ID_MAP', () => {
  it('only points at real catalogue ids', () => {
    for (const id of Object.values(HEVY_ID_MAP)) {
      expect(EXIDX[id], `catalogue missing ${id}`).toBeTruthy()
    }
  })

  // The four mappings the pruned map keeps: every other template of the old map pointed
  // at a strength or cardio exercise this catalogue no longer ships, and resolves to null.
  // Map lookup is the only resolution path — titles are never guessed at runtime.
  const PINNED = {
    '7DA843A3': '3469', // Downward Facing Dog
    B9380898: '5055', // Dead Hang
    '8C9D2928': '4867', // Yoga
    '4288G454': '2939', // Kettlebell Halo
  }
  for (const [hid, want] of Object.entries(PINNED)) {
    it(`maps ${hid} → ${want} (${EXIDX[want]?.n})`, () => {
      expect(HEVY_ID_MAP[hid]).toBe(want)
      expect(matchHevyTemplate({ id: hid, title: 'ignored localized name' })).toBe(want)
    })
  }

  it('leaves catalogue gaps unmapped (import as custom)', () => {
    for (const id of ['E23F1F2B', '6D54A050', '911A58D3']) {
      expect(HEVY_ID_MAP[id]).toBeUndefined()
      expect(matchHevyTemplate({ id, title: 'whatever' })).toBeNull()
    }
  })
})

describe('matchHevyTemplate', () => {
  it('is map-only — title never overrides the id', () => {
    expect(matchHevyTemplate({ id: '7DA843A3', title: 'Totally Wrong Name' })).toBe('3469')
    expect(matchHevyTemplate({ id: 'DEADBEEF', title: 'Bench Press' })).toBeNull()
  })
})

describe('parseHevyWorkouts', () => {
  it('maps by template id, not the localized workout title', () => {
    const parsed = parseHevyWorkouts([WORKOUT], TEMPLATES, { unit: 'kg' })
    expect(parsed.error).toBeUndefined()
    expect(parsed.source).toBe('Hevy')
    expect(parsed.workouts).toHaveLength(1)

    const entries = parsed.workouts[0].entries
    const dog = entries.find(e => e.id === '3469')
    expect(dog).toBeTruthy()
    expect(dog.sets[0]).toMatchObject({ w: 25, r: 15, phase: 'warmup' })
    expect(dog.sets[1]).toMatchObject({ w: 52, r: 15, rpe: 8 })
    expect(dog.topW).toBe(52)

    const hang = entries.find(e => e.id === '5055')
    expect(hang).toBeTruthy()
    expect(hang.sets[0]).toMatchObject({ min: 3, done: true })
    expect(parsed.warmups).toBe(1)
    expect(parsed.rpeSets).toBe(1)
    // The stored volume leaves the warm-up out, like a workout finished in the app (QA C14):
    // 52×15 + 52×10 + 20×12 = 1,540, not 1,915.
    expect(parsed.workouts[0].vol).toBe(1540)

    const custom = entries.find(e => String(e.id).startsWith('im'))
    expect(custom).toBeTruthy()
    expect(parsed.customEx.some(c => c.id === custom.id && c.n === 'my invented landmine twist')).toBe(true)
    expect(parsed.customEx.find(c => c.id === custom.id).bp).toBe('waist')
    expect(parsed.unmatchedNames).toContain('My Invented Landmine Twist')
  })

  it('keeps a weight to the hundredth: 20.41 kg is 45 lb', () => {
    const w = { ...WORKOUT, exercises: [{ ...WORKOUT.exercises[0], sets: [{ ...WORKOUT.exercises[0].sets[1], weight_kg: 20.41 }] }] }
    expect(parseHevyWorkouts([w], TEMPLATES, { unit: 'kg' }).workouts[0].entries[0].sets[0].w).toBe(20.41)
    expect(parseHevyWorkouts([w], TEMPLATES, { unit: 'lb' }).workouts[0].entries[0].sets[0].w).toBe(45)
  })

  it('converts kg weights into a lb profile', () => {
    const parsed = parseHevyWorkouts([WORKOUT], TEMPLATES, { unit: 'lb' })
    const dog = parsed.workouts[0].entries.find(e => e.id === '3469')
    expect(dog.sets.find(s => s.r === 15 && !s.phase).w).toBeCloseTo(114.6, 0)
    expect(parsed.converted).toBe(true)
  })

  // Two Hevy workouts on one day used to be merged into one (GitHub #505).
  it('keeps two Hevy sessions on the same local day apart', () => {
    const a = { ...WORKOUT, id: 'a', title: 'AM', exercises: [WORKOUT.exercises[0]] }
    const b = {
      ...WORKOUT, id: 'b', title: 'PM',
      start_time: '2026-08-25T18:00:00+00:00',
      end_time: '2026-08-25T19:00:00+00:00',
      exercises: [WORKOUT.exercises[1]],
    }
    const parsed = parseHevyWorkouts([a, b], TEMPLATES, { unit: 'kg' })
    expect(parsed.workouts).toHaveLength(2)
    expect(parsed.workouts.map(w => w.name)).toEqual(['AM', 'PM'])
    expect(parsed.workouts[0].id).not.toBe(parsed.workouts[1].id)
    // Both arrive once; the same payload again adds nothing.
    const S = { workouts: [], customEx: [], exWeights: {}, bodyweight: [] }
    expect(mergeImport(S, parsed).added).toBe(2)
    expect(mergeImport(S, parsed).added).toBe(0)
    expect(S.workouts).toHaveLength(2)
  })
})

describe('parseHevyBodyweight', () => {
  it('reads weigh-ins in the profile unit', () => {
    const parsed = parseHevyBodyweight([
      { id: 1, date: '2026-08-23', weight_kg: 83.2, created_at: '2026-08-23T18:22:48.070Z' },
    ], { unit: 'kg' })
    expect(parsed.bodyweight).toEqual([{ d: '2026-08-23', w: 83.2, t: expect.any(Number) }])
  })

  it('keeps the hundredth, in either unit', () => {
    const m = [{ id: 1, date: '2026-08-23', weight_kg: 83.25, created_at: '2026-08-23T18:22:48.070Z' }]
    expect(parseHevyBodyweight(m, { unit: 'kg' }).bodyweight[0].w).toBe(83.25)
    expect(parseHevyBodyweight(m, { unit: 'lb' }).bodyweight[0].w).toBe(183.53)
  })
})

describe('mergeImport with Hevy payloads', () => {
  it('adds workouts and skips days that already exist', () => {
    const parsed = parseHevyWorkouts([WORKOUT], TEMPLATES, { unit: 'kg' })
    const S = { workouts: [], customEx: [], exWeights: {}, bodyweight: [] }
    const first = mergeImport(S, parsed)
    expect(first.added).toBe(1)
    expect(S.customEx.length).toBe(1)
    const second = mergeImport(S, parsed)
    expect(second.added).toBe(0)
    expect(S.workouts).toHaveLength(1)
  })
})

describe('localWhen', () => {
  it('parses an ISO timestamp into a local calendar day', () => {
    const w = localWhen('2026-08-25T10:10:24+00:00')
    expect(w.d).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(w.t).toBeGreaterThanOrEqual(0)
  })
})

describe('importHevyData', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })

  it('pages templates and workouts, never persists the key', async () => {
    const calls = []
    vi.stubGlobal('fetch', vi.fn(async (url, opts) => {
      calls.push({ url: String(url), key: opts.headers['api-key'] })
      const u = String(url)
      if (u.includes('/exercise_templates')) {
        return { ok: true, status: 200, json: async () => ({ page: 1, page_count: 1, exercise_templates: TEMPLATES }) }
      }
      if (u.includes('/workouts')) {
        return { ok: true, status: 200, json: async () => ({ page: 1, page_count: 1, workouts: [WORKOUT] }) }
      }
      if (u.includes('/routines')) {
        return { ok: true, status: 200, json: async () => ({ page: 1, page_count: 1, routines: [] }) }
      }
      if (u.includes('/body_measurements')) {
        return { ok: true, status: 200, json: async () => ({ page: 1, page_count: 1, body_measurements: [] }) }
      }
      return { ok: false, status: 404, json: async () => ({}) }
    }))

    const result = await importHevyData('test-key-not-stored', { unit: 'kg' })
    expect(result.workouts.workouts).toHaveLength(1)
    expect(result.routines.routines).toHaveLength(0)
    expect(result.bodyweight.bodyweight).toHaveLength(0)
    expect(calls.every(c => c.key === 'test-key-not-stored')).toBe(true)
  })

  it('surfaces a refused key as HevyApiError auth', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 401, json: async () => ({}) })))
    await expect(importHevyData('bad')).rejects.toMatchObject({ name: 'HevyApiError', message: 'auth' })
  })
})

describe('parseHevyRoutines', () => {
  const ROUTINE = {
    id: 'r1',
    title: 'Oberkörper 2',
    exercises: [
      {
        title: 'Toter Hang',
        exercise_template_id: 'B9380898',
        superset_id: null,
        sets: [{ type: 'normal', weight_kg: null, reps: null, distance_meters: null, duration_seconds: 180 }],
      },
      {
        title: 'Herabschauender Hund',
        exercise_template_id: '7DA843A3',
        superset_id: 1,
        sets: [
          { type: 'warmup', weight_kg: 25, reps: 15 },
          { type: 'normal', weight_kg: 52, reps: 15 },
          { type: 'normal', weight_kg: 52, reps: 12 },
          { type: 'normal', weight_kg: 52, reps: 10 },
        ],
      },
      {
        title: 'Yoga partner',
        exercise_template_id: '8C9D2928', // yoga → 4867
        superset_id: 1,
        sets: [
          { type: 'normal', weight_kg: 20, reps: 12 },
          { type: 'normal', weight_kg: 20, reps: 12 },
        ],
      },
    ],
  }

  it('builds openGym routine configs from Hevy sets', () => {
    const parsed = parseHevyRoutines([ROUTINE], TEMPLATES, { unit: 'kg' })
    expect(parsed.routines).toHaveLength(1)
    expect(parsed.routines[0].name).toBe('Oberkörper 2')
    expect(parsed.exerciseCount).toBe(3)

    const [cardio, pull, row] = parsed.routines[0].ex
    expect(cardio.id).toBe('5055')
    // A duration routine set lands as seconds, not minutes (the workout path converts to min).
    expect(cardio).toMatchObject({ sets: 1, sec: 180 })
    expect(pull.id).toBe('3469')
    expect(pull).toMatchObject({ sets: 3, reps: 15, weight: 52, warmupSets: 1 })
    expect(row.id).toBe('4867')
    expect(pull.sg).toBeTruthy()
    expect(pull.sg).toBe(row.sg)
  })

  // D#876: a long Hevy note (form cues, a whole warm-up) came over cut at 280 characters.
  it('keeps a long exercise note whole', () => {
    const long = 'Keep the elbows tucked and squeeze at the top. '.repeat(20).trim()
    expect(long.length).toBeGreaterThan(900)
    const routine = { ...ROUTINE, exercises: ROUTINE.exercises.map((e, i) => (i === 1 ? { ...e, notes: long } : e)) }
    const parsed = parseHevyRoutines([routine], TEMPLATES, { unit: 'kg' })
    expect(parsed.routines[0].ex[1].note).toBe(long)
  })

  it('mergeHevyRoutines replaces a routine it imported before instead of duplicating it', () => {
    const parsed = parseHevyRoutines([ROUTINE], TEMPLATES, { unit: 'kg' })
    const S = { routines: [], customEx: [] }
    expect(mergeHevyRoutines(S, parsed)).toEqual({ added: 1, updated: 0 })
    expect(S.routines).toHaveLength(1)
    expect(S.routines[0].hevyId).toBe(ROUTINE.id)
    const firstId = S.routines[0].id
    S.routines[0].name = 'renamed locally'
    expect(mergeHevyRoutines(S, parsed)).toEqual({ added: 0, updated: 1 })
    expect(S.routines).toHaveLength(1)
    expect(S.routines[0].id).toBe(firstId)
    expect(S.routines[0].name).toBe(ROUTINE.title)
  })

  it('mergeHevyRoutines still adds a routine that carries no Hevy id', () => {
    const parsed = parseHevyRoutines([{ ...ROUTINE, id: undefined }], TEMPLATES, { unit: 'kg' })
    const S = { routines: [], customEx: [] }
    mergeHevyRoutines(S, parsed); mergeHevyRoutines(S, parsed)
    expect(S.routines).toHaveLength(2)
  })
})

describe('buildHevyExerciseMap', () => {
  it('indexes every template id from the static map', () => {
    const map = buildHevyExerciseMap(TEMPLATES)
    expect(map.get('7DA843A3')).toBe('3469')
    expect(map.get('B9380898')).toBe('5055')
    expect(map.get('DEADBEEF')).toBeNull()
    expect(map.size).toBe(TEMPLATES.length)
  })
})

describe('parseHevyWorkouts past midnight', () => {
  it('a session ending after midnight keeps its length', () => {
    // Local-time ISO strings, so the test reads the same in every time zone.
    const late = { ...WORKOUT, start_time: '2026-09-06T23:30:00', end_time: '2026-09-07T00:20:00' }
    const [w] = parseHevyWorkouts([late], TEMPLATES, { unit: 'kg' }).workouts
    expect(w.d).toBe('2026-09-06')
    expect((w.end - w.start) / 60000).toBe(50)
  })
})

describe('hevySummaryCounts', () => {
  // One library exercise and one custom one, in both a workout and a routine.
  const exercises = [
    { title: 'Downward Facing Dog', exercise_template_id: '7DA843A3', superset_id: null, sets: [{ type: 'normal', weight_kg: 50, reps: 10 }] },
    { title: 'Lying Neck Rotation', exercise_template_id: 'my-own-template', superset_id: null, sets: [{ type: 'normal', weight_kg: 2, reps: 15 }] },
  ]
  const workout = { id: 'w1', title: 'Neck', start_time: '2026-01-12T10:00:00Z', end_time: '2026-01-12T11:00:00Z', exercises }
  const routine = { id: 'r1', title: 'Neck', exercises }

  it('counts an exercise in both the workouts and the routines once, from the parts switched on', () => {
    const w = parseHevyWorkouts([workout], TEMPLATES, { unit: 'kg' })
    const r = parseHevyRoutines([routine], TEMPLATES, { unit: 'kg' })
    expect([w.matched + r.matched, w.created + r.created]).toEqual([2, 2])   // the sums count each twice
    expect(hevySummaryCounts(w, r)).toEqual({ matched: 1, created: 1 })
    expect(hevySummaryCounts(w, r, { workouts: false })).toEqual({ matched: 1, created: 1 })
    expect(hevySummaryCounts(w, r, { workouts: false, routines: false })).toEqual({ matched: 0, created: 0 })
  })
})
