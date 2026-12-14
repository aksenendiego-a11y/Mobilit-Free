// "Montar mobilidade": the Gowod-style mobility builder. Two modes:
//  - Daily: pick body regions, pick minutes, get a time-based plan.
//  - Cross: pick (or type) today's WOD movements, pick pre/post-WOD and
//    minutes, get a mobility plan specific to that workout.
// The generated plan previews on screen and can be saved as an ordinary
// routine — then it runs as a guided session like any other routine —
// or saved and started right away. Reached from Plan → Routines
// ("Montar mobilidade") and at /mobility.
import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { t, getLang, exerciseNameFor } from '../lib/i18n.js'
import { EXIDX } from '../lib/exercises.js'
import { REGIONS, regionById, regionLabel } from '../lib/mobility-regions.js'
import { CROSS_MOVEMENTS, EQUIPMENT_FILTERS, crossMovementLabel, movementEquipment, resolveCrossMovement } from '../lib/cross-mobility-map.js'
import { buildMobilityPlan, buildCrossPlan, planToRoutine, MOBILITY_DURATIONS } from '../lib/mobility-planner.js'
import { latestAssessment, scoreBand, scoreBandLabel } from '../lib/mobility-assessment.js'
import { buildWeeklyPlan, isWeeklyPlan, weeklyDayStatus, WEEK_ORDER, DEFAULT_WEEKDAYS } from '../lib/mobility-weekly.js'
import { DAYN, fmtDate, todayISO } from '../lib/format.js'
import { Button, Section, Segmented, TextField } from '../components/ui.jsx'
import { startOrPreview } from '../components/StartSheets.jsx'

const fmtSec = sec => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`

export default function MobilityBuilder() {
  const nav = useNavigate()
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const assessment = latestAssessment(S.mobilityAssessments || [])
  const [params] = useSearchParams()
  const weeklyPlan = isWeeklyPlan(S.mobilityWeeklyPlan) ? S.mobilityWeeklyPlan : null
  const [mode, setMode] = useState(['cross', 'weekly'].includes(params.get('mode')) ? params.get('mode') : 'daily')
  const [weekdays, setWeekdays] = useState(weeklyPlan?.weekdays?.length ? weeklyPlan.weekdays : DEFAULT_WEEKDAYS)
  const [weeklyMinutes, setWeeklyMinutes] = useState(weeklyPlan?.minutes || 10)
  const [savedDays, setSavedDays] = useState({})
  const [regions, setRegions] = useState(['quadril', 'ombro'])
  const [minutes, setMinutes] = useState(10)
  const [phase, setPhase] = useState(params.get('phase') === 'post' ? 'post' : 'pre')
  // Entered from the Before/After the workout shortcuts: only the Cross tab, since
  // Daily mobility and Weekly plan already live behind the Daily shortcut.
  const wodOnly = params.get('from') === 'wod'
  const [picked, setPicked] = useState([])
  const [typed, setTyped] = useState('')
  const [query, setQuery] = useState('')
  const [equipment, setEquipment] = useState('all')
  const [plan, setPlan] = useState(null)
  const [unresolved, setUnresolved] = useState([])
  const [savedId, setSavedId] = useState(null)
  const [error, setError] = useState('')

  const lang = getLang()
  const toggle = (list, setList, id) => setList(list.includes(id) ? list.filter(x => x !== id) : [...list, id])

  const generate = () => {
    setError('')
    setSavedId(null)
    if (mode === 'daily') {
      if (!regions.length) { setError(t('Pick at least one region.')); return }
      setPlan(buildMobilityPlan({ regions, minutes, phase: 'daily', assessment }))
      setUnresolved([])
    } else {
      if (!picked.length && !typed.trim()) { setError(t('Pick at least one movement.')); return }
      const inputs = [...picked]
      if (typed.trim()) inputs.push(typed.trim())
      const { plan: p, unresolved: u } = buildCrossPlan({ movements: inputs, minutes, phase, seed: Date.now() % 2147483647 })
      setPlan(p)
      setUnresolved(u)
      if (!p) setError(t('Pick at least one movement.'))
    }
  }

  const addTyped = () => {
    const m = resolveCrossMovement(typed)
    if (m) {
      if (!picked.includes(m.id)) setPicked([...picked, m.id])
      setTyped('')
      setError('')
    } else if (typed.trim()) {
      setError(t('No movement matched “{0}”.', typed.trim()))
    }
  }

  const save = (startAfter) => {
    if (!plan) return
    const routine = planToRoutine(plan)
    update(s => { s.routines.push(routine) })
    setSavedId(routine.id)
    if (startAfter) startOrPreview([routine.id])
  }

  const generateWeek = () => {
    setError('')
    if (!weekdays.length) { setError(t('Pick at least one day.')); return }
    const week = buildWeeklyPlan({
      weekdays, minutes: weeklyMinutes, assessment,
      workouts: S.workouts || [], seed: Date.now() % 2147483647,
    })
    if (!week) { setError(t('Pick at least one day.')); return }
    // Regenerating replaces the stored week explicitly; the old one is
    // not merged into the new one.
    update(s => { s.mobilityWeeklyPlan = week })
    setSavedDays({})
  }

  const saveDay = (day, startAfter) => {
    if (savedDays[day.dateIso]) {
      if (startAfter) startOrPreview([savedDays[day.dateIso]])
      return
    }
    const routine = planToRoutine(day, `${t('Weekly plan')} — ${t(DAYN[day.weekday])}`)
    if (!routine) return
    update(s => { s.routines.push(routine) })
    setSavedDays(prev => ({ ...prev, [day.dateIso]: routine.id }))
    if (startAfter) startOrPreview([routine.id])
  }

  const planRegions = useMemo(() => plan ? [...new Set(plan.items.map(i => i.region))] : [], [plan])

  // 131 movements is too many chips to scan: filter the list by name, pt
  // label or keyword as the user types (accent- and case-insensitive).
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  const shownMovements = useMemo(() => {
    const q = norm(query).trim().replace(/\bdumbell\b/g, 'dumbbell').replace(/\bhalteres\b/g, 'dumbbell').replace(/\bhaltere\b/g, 'dumbbell')
    return CROSS_MOVEMENTS.filter(m =>
      (equipment === 'all' || movementEquipment(m) === equipment) &&
      (!q || norm(crossMovementLabel(m, lang)).includes(q) ||
        norm(m.name).includes(q) ||
        m.keywords.some(k => norm(k).includes(q))))
  }, [query, lang, equipment])

  return <div className="narrow mobility-page">
    <div className="hdr"><div><h1>{wodOnly ? t(phase === 'post' ? 'After the workout' : 'Before the workout') : t('Build mobility')}</h1>
    <p className="sub">{t('A mobility plan for today, by body region or by your Workout of the day.')}</p></div></div>

    <Section title={t('Your mobility profile')}>
      {assessment
        ? <p>{t('Your mobility score: {0}', assessment.overall)} — {scoreBandLabel(scoreBand(assessment.overall), lang)}</p>
        : <p className="sub">{t('No assessment yet.')}</p>}
      <Button variant="tinted" onClick={() => nav('/mobility/assessment')}>
        {assessment ? t('See my assessment') : t('Take the assessment')}
      </Button>
    </Section>

    <Section title={t('What to build')}>
      <Segmented options={wodOnly
        ? [{ value: 'cross', label: t('Workout of the day') }]
        : [
          { value: 'daily', label: t('Daily mobility') },
          { value: 'weekly', label: t('Weekly plan') },
          { value: 'cross', label: t('Workout of the day') },
        ]} value={mode} onChange={v => { setMode(v); setPlan(null); setSavedId(null); setError('') }} />
    </Section>


    {mode === 'weekly' && <>
      <Section title={t('Training days')} footer={t('Pick the days you will do mobility. The other days are rest.')}>
        <div className="chips-row">
          {WEEK_ORDER.map(d => <button key={d} type="button" className={'chip' + (weekdays.includes(d) ? ' on' : '')}
            aria-pressed={weekdays.includes(d)} onClick={() => toggle(weekdays, setWeekdays, d)}>
            {t(DAYN[d])}</button>)}
        </div>
      </Section>
      <Section title={t('Duration')}>
        <Segmented options={MOBILITY_DURATIONS.map(m => ({ value: m, label: `${m} min` }))} value={weeklyMinutes} onChange={setWeeklyMinutes} />
      </Section>
      {error && <p className="intg-problem" role="alert">{error}</p>}
      <Button variant="primary" icon="plus" onClick={generateWeek}>
        {weeklyPlan ? t('Regenerate week') : t('Generate week')}
      </Button>
      <Section title={t('Your week')}
        footer={t('The eleven regions are spread over your training days, weakest areas first. Exercises do not repeat within the week.')}>
        {!weeklyPlan && <p className="sub">{t('No weekly plan yet. Pick your days and minutes, then generate the week.')}</p>}
        {weeklyPlan && <>
          <p className="sub">{t('Week of {0}', fmtDate(weeklyPlan.weekStartIso))}</p>
          {weeklyPlan.assessmentId && <p className="sub">{t('Prioritizing your lowest-scored areas.')}</p>}
          {weeklyPlan.days.map(day => {
            const status = weeklyDayStatus(day, S.workouts || [], todayISO())
            const statusLabel = { rest: t('Rest day'), done: t('Done'), today: t('Today'), pending: t('Pending'), missed: t('Missed') }[status]
            return <div key={day.dateIso} className="weekly-day">
              <div className="row between">
                <span className="tt">{t(DAYN[day.weekday])} · {fmtDate(day.dateIso)}</span>
                <span className="tag">{statusLabel}</span>
              </div>
              {day.rest
                ? <p className="sub">{t('Rest day')}</p>
                : <>
                  <p className="sub">{t('Focus: {0}', day.regions.map(id => regionLabel(regionById(id), lang)).join(', '))} · {day.minutes} min</p>
                  <div className="list">
                    {day.items.map((item, i) => {
                      const ex = EXIDX[item.id]
                      if (!ex) return null
                      return <div key={item.id + i} className="item">
                        <span className="grow"><span className="tt">{exerciseNameFor(ex)}</span>
                          <span className="ss">{regionLabel(regionById(item.region), lang)}</span></span>
                        <span className="tag">{fmtSec(item.sec)}</span>
                      </div>
                    })}
                  </div>
                  <div className="row" style={{ marginTop: 10 }}>
                    <Button variant="primary" aria-label={`${t('Start')} — ${t(DAYN[day.weekday])}`} onClick={() => saveDay(day, true)}>{t('Start')}</Button>
                    {savedDays[day.dateIso]
                      ? <Button variant="tinted" onClick={() => nav('/plan/r/' + savedDays[day.dateIso])}>{t('Open in Plan')}</Button>
                      : <Button variant="tinted" aria-label={`${t('Save as routine')} — ${t(DAYN[day.weekday])}`} onClick={() => saveDay(day, false)}>{t('Save as routine')}</Button>}
                  </div>
                </>}
            </div>
          })}
        </>}
      </Section>
    </>}

    {mode === 'daily' ? <Section title={t('Body regions')} footer={t('Pick one or more regions.')}>
      <div className="chips-row">
        {REGIONS.map(r => <button key={r.id} type="button" className={'chip' + (regions.includes(r.id) ? ' on' : '')}
          aria-pressed={regions.includes(r.id)} onClick={() => toggle(regions, setRegions, r.id)}>
          {regionLabel(r, lang)}</button>)}
      </div>
    </Section> : mode === 'cross' ? <>
      <Section title={t('Workout movements')} footer={t('Pick from the list, or type a movement and add it.')}>
        <div className="row" style={{ marginBottom: 10 }}>
          <TextField value={query} onChange={e => setQuery(e.target.value)} placeholder={t('Search movements…')} />
        </div>
        <div className="chips-row" style={{ marginBottom: 10 }} aria-label={t('Equipment')}>
          {EQUIPMENT_FILTERS.map(eq => <button key={eq} type="button" className={'chip' + (equipment === eq ? ' on' : '')}
            aria-pressed={equipment === eq} onClick={() => setEquipment(eq)}>
            {t({ all: 'All', dumbbells: 'Dumbbells', barbell: 'Barbell', kettlebell: 'Kettlebell', gymnastics: 'Gymnastics', cardio: 'Cardio', other: 'Other' }[eq])} {eq === 'all' ? CROSS_MOVEMENTS.length : CROSS_MOVEMENTS.filter(m => movementEquipment(m) === eq).length}</button>)}
        </div>
        {shownMovements.length === 0 && <p className="sub">{t('No movement matched “{0}”.', query.trim())}</p>}
        <div className="chips-row">
          {shownMovements.map(m => <button key={m.id} type="button" className={'chip' + (picked.includes(m.id) ? ' on' : '')}
            aria-pressed={picked.includes(m.id)} onClick={() => toggle(picked, setPicked, m.id)}>
            {crossMovementLabel(m, lang)}</button>)}
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <TextField value={typed} onChange={e => setTyped(e.target.value)} placeholder={t('Type a movement…')}
            onKeyDown={e => { if (e.key === 'Enter') addTyped() }} />
          <Button variant="tinted" onClick={addTyped}>{t('Add')}</Button>
        </div>
      </Section>
      <Section title={t('When')}>
        <Segmented options={[
          { value: 'pre', label: t('Before the workout') },
          { value: 'post', label: t('After the workout') },
        ]} value={phase} onChange={setPhase} />
      </Section>
    </> : null}

    {mode !== 'weekly' && <>
    <Section title={t('Duration')}>
      <Segmented options={MOBILITY_DURATIONS.map(m => ({ value: m, label: `${m} min` }))} value={minutes} onChange={setMinutes} />
    </Section>

    {error && <p className="intg-problem" role="alert">{error}</p>}
    <Button variant="primary" icon="plus" onClick={generate}>{t('Build plan')}</Button>

    {plan && <>
      <Section title={t('Your plan')} footer={t('Regions worked: {0}', planRegions.map(id => regionLabel(regionById(id), lang)).join(', '))}>
        <div className="list">
          {plan.items.map((item, i) => {
            const ex = EXIDX[item.id]
            if (!ex) return null
            return <div key={item.id + i} className="item">
              <span className="grow"><span className="tt">{exerciseNameFor(ex)}</span>
                <span className="ss">{regionLabel(regionById(item.region), lang)}</span></span>
              <span className="tag">{fmtSec(item.sec)}</span>
            </div>
          })}
        </div>
        <p className="sub">{t('{0} exercises, {1} in total.', plan.items.length, fmtSec(plan.totalSec))}</p>
        {plan.assessmentId && <p className="sub">{t('Prioritizing your lowest-scored areas.')}</p>}
        {unresolved.length > 0 && <p className="sub">{t('Not matched: {0}', unresolved.join(', '))}</p>}
      </Section>
      {savedId
        ? <Button variant="tinted" onClick={() => nav('/plan/r/' + savedId)}>{t('Open in Plan')}</Button>
        : <div className="row">
          <Button variant="tinted" onClick={() => save(false)}>{t('Save as routine')}</Button>
          <Button variant="primary" onClick={() => save(true)}>{t('Save and start')}</Button>
        </div>}
    </>}
    </>}
  </div>
}
