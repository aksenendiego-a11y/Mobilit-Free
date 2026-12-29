// "Avaliação de mobilidade": 10 tests approved by Diego on 2026-12-20,
// GOWOD-style flow — instructions with the character's own exercise photo
// and a do/avoid checklist, then insert the result: a discrete slider
// compared with the image for slider tests, or the gyroscope (calibrate,
// move to the limit, hold; straddle split holds 3 s) for gyro tests.
// Shoulder/hip/thoracic gyro tests are unchanged from the 6-area version;
// leg tests are new. If no sensor answers, a clearly labelled simulation
// slider stands in for gyro tests and the record is tagged 'simulation'.
// Legacy 6-area/manual records stay readable in profile/history.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { t, getLang } from '../lib/i18n.js'
import {
  ASSESSMENT_AREAS, ASSESSMENT_GROUPS, ASSESSMENT_TESTS, angleBetweenOrientations,
  assessmentDelta, assessmentGroupLabel, assessmentMethodLabel, assessmentTestLabel,
  createAssessment10, initialHoldState, latestAssessment, scoreBand, scoreBandLabel,
  scoreTestFromAngle, updateHold,
} from '../lib/mobility-assessment.js'
import { EXIDX, imgSrc } from '../lib/exercises.js'
import { vibrate } from '../lib/sound.js'
import { Button, Section } from '../components/ui.jsx'

const fmtDelta = d => (d > 0 ? `+${d}` : `${d}`)

function ScoreBar({ score }) {
  return <progress max="100" value={score} aria-label={`${score}/100`} style={{ width: '100%' }}>{score}/100</progress>
}

// Approved explanatory video per test (Diego, 2026-12-28), served as a
// local asset so it works in the PWA (relative to the Pages base) and
// inside the APK. No autoplay: the user taps play. The start-to-finish
// photo stays as poster and as fallback outside the instruction phase.
function TestVideo({ test }) {
  const ex = EXIDX[test.photo]
  if (!test.video) return <TestPhoto test={test} />
  return <div className="assessment-video">
    <video key={test.id} controls playsInline preload="metadata"
      poster={ex ? imgSrc(ex) : undefined}
      src={`assessment-videos/${test.video}`}
      aria-label={assessmentTestLabel(test, getLang())} />
  </div>
}

function TestPhoto({ test }) {
  const ex = EXIDX[test.photo]
  if (!ex) return null
  return <div className="exmedia own-exercise-photo assessment-photo">
    <img decoding="async" draggable={false} src={imgSrc(ex)} alt={assessmentTestLabel(test, getLang())} />
  </div>
}

export default function MobilityAssessment() {
  const nav = useNavigate()
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const [taking, setTaking] = useState(false)
  const [step, setStep] = useState(0)
  const [phase, setPhase] = useState('instruct') // instruct | measuring | slider | captured
  const [results, setResults] = useState({})
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [sensor, setSensor] = useState('unknown') // unknown | live | simulation
  const [liveAngle, setLiveAngle] = useState(0)
  const [simAngle, setSimAngle] = useState(0)
  const [levelIdx, setLevelIdx] = useState(2)
  const [captured, setCaptured] = useState(null) // {score, degrees?, method}
  const [holdProgress, setHoldProgress] = useState(0) // 0–1 still-hold countdown

  const lang = getLang()
  const pt = String(lang || '').startsWith('pt')
  const assessments = S.mobilityAssessments || []
  const sorted = useMemo(() => [...assessments]
    .filter(a => a && typeof a.overall === 'number')
    .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')) || (a.createdAt || 0) - (b.createdAt || 0)),
  [assessments])
  const latest = latestAssessment(assessments)
  const previous = sorted.length > 1 ? sorted[sorted.length - 2] : null
  const delta = assessmentDelta(previous, latest)
  const test = ASSESSMENT_TESTS[step]

  const readingRef = useRef(null)
  const calibrationRef = useRef(null)
  const holdRef = useRef(initialHoldState())
  const phaseRef = useRef(phase)
  phaseRef.current = phase
  const sensorRef = useRef(sensor)
  sensorRef.current = sensor
  const testRef = useRef(test)
  testRef.current = test

  const captureGyro = (degrees, method) => {
    const current = testRef.current
    if (!current || degrees == null) return
    const score = scoreTestFromAngle(current.id, degrees)
    setCaptured({ score, degrees: Math.round(degrees), method })
    setResults(r => ({ ...r, [current.id]: { score, degrees: Math.round(degrees), method } }))
    setHoldProgress(0)
    setPhase('captured')
    try { vibrate([80, 40, 80]) } catch { /* no vibration here */ }
  }
  const captureRef = useRef(captureGyro)
  captureRef.current = captureGyro

  useEffect(() => {
    if (!taking) return undefined
    let gotReading = false
    const onOrientation = e => {
      if (e.alpha == null && e.beta == null && e.gamma == null) return
      gotReading = true
      readingRef.current = { alpha: e.alpha, beta: e.beta, gamma: e.gamma }
      if (sensorRef.current !== 'live') setSensor('live')
      if (phaseRef.current === 'measuring' && calibrationRef.current) {
        const angle = angleBetweenOrientations(calibrationRef.current, readingRef.current)
        if (angle != null) {
          setLiveAngle(angle)
          const { state, captured: cap, holdProgress: hp } = updateHold(holdRef.current, angle, performance.now(),
            { holdMs: testRef.current?.holdMs || 2000 })
          holdRef.current = state
          setHoldProgress(hp || 0)
          if (cap != null) captureRef.current(cap, 'gyro')
        }
      }
    }
    window.addEventListener('deviceorientation', onOrientation)
    const timer = setTimeout(() => {
      if (!gotReading) setSensor(s => (s === 'live' ? s : 'simulation'))
    }, 3000)
    return () => {
      window.removeEventListener('deviceorientation', onOrientation)
      clearTimeout(timer)
    }
  }, [taking])

  useEffect(() => {
    if (phase !== 'measuring' || sensor !== 'simulation') return undefined
    holdRef.current = initialHoldState()
    const started = performance.now()
    const id = setInterval(() => {
      const { state, captured: cap, holdProgress: hp } = updateHold(holdRef.current, simAngle, performance.now(),
        { holdMs: testRef.current?.holdMs || 2000 })
      holdRef.current = state
      setHoldProgress(hp || 0)
      if (cap != null && performance.now() - started > 300) {
        clearInterval(id)
        captureRef.current(cap, 'simulation')
      }
    }, 120)
    return () => clearInterval(id)
  }, [phase, sensor, simAngle])

  const start = async () => {
    setResults({})
    setStep(0)
    setPhase('instruct')
    setSaved(false)
    setError('')
    setSensor('unknown')
    setCaptured(null)
    setLevelIdx(2)
    calibrationRef.current = null
    try {
      const DOE = window.DeviceOrientationEvent
      if (DOE && typeof DOE.requestPermission === 'function') {
        const answer = await DOE.requestPermission()
        if (answer !== 'granted') setSensor('simulation')
      }
    } catch {
      setSensor('simulation')
    }
    setTaking(true)
  }

  const beginTest = () => {
    setError('')
    if (test.kind === 'slider') { setLevelIdx(2); setPhase('slider'); return }
    holdRef.current = initialHoldState()
    setHoldProgress(0)
    setLiveAngle(0)
    setSimAngle(0)
    if (sensor === 'live') {
      if (!readingRef.current) { setError(t('Waiting for the gyroscope… hold the start position.')); return }
      calibrationRef.current = readingRef.current
    }
    setPhase('measuring')
  }

  const confirmSlider = () => {
    const level = test.levels[levelIdx]
    setCaptured({ score: level.score, method: 'slider' })
    setResults(r => ({ ...r, [test.id]: { score: level.score, level: levelIdx, method: 'slider' } }))
    setHoldProgress(0)
    setPhase('captured')
    try { vibrate([80, 40, 80]) } catch { /* no vibration here */ }
  }

  const next = () => {
    setCaptured(null)
    calibrationRef.current = null
    if (step < ASSESSMENT_TESTS.length - 1) {
      setStep(s => s + 1)
      setPhase('instruct')
    } else {
      const record = createAssessment10(results)
      if (!record) { setError(t('Measure at least one area to save.')); return }
      update(s => { s.mobilityAssessments = [...(s.mobilityAssessments || []), record] })
      setTaking(false)
      setSaved(true)
    }
  }

  const shownAngle = sensor === 'simulation' ? simAngle : liveAngle
  const shownScore = test?.kind === 'gyro' ? scoreTestFromAngle(test.id, shownAngle) : null
  const steps = test ? (pt ? test.stepsPt : test.steps) : []
  const avoid = test ? (pt ? test.avoidPt : test.avoid) : ''

  // Profile rows: 10-test records list tests; legacy records list areas.
  const profileRows = latest?.version === 10
    ? ASSESSMENT_TESTS.map(x => ({ id: x.id, label: assessmentTestLabel(x, lang) }))
    : ASSESSMENT_AREAS.map(x => ({ id: x.id, label: pt ? x.pt : x.name }))

  return <div className="narrow mobility-page">
    <div className="hdr"><div><h1>{t('Mobility assessment')}</h1>
    <p className="sub">{t('Ten short tests: follow the steps, insert your result, and get your mobility score.')}</p></div></div>

    {taking && test ? <>
      <Section title={t('Test {0} of {1}', step + 1, ASSESSMENT_TESTS.length)}>
        <h2>{assessmentTestLabel(test, lang)}</h2>
        <p className="sub">{assessmentGroupLabel(test.group, lang)}</p>
        {phase === 'instruct' ? <TestVideo test={test} /> : <TestPhoto test={test} />}
        <ol className="assessment-steps">
          {steps.map(stepText => <li key={stepText}>{stepText}</li>)}
        </ol>
        <p className="sub">{avoid}</p>
        {test.kind === 'gyro' && <p className="sub">{t('Reference: {0}°. Stop if it hurts — never force the movement.', test.referenceDeg)}</p>}

        {test.kind === 'gyro' && sensor === 'simulation' && phase !== 'captured' && <p className="intg-problem" role="status">
          {t('Simulation — not a real measurement. No gyroscope answered on this device, so use the slider to see how the test works.')}
        </p>}
        {test.kind === 'gyro' && sensor === 'unknown' && phase === 'instruct' && <p className="sub" role="status">{t('Checking the gyroscope…')}</p>}

        {phase === 'instruct' && <>
          <p className="sub">{test.kind === 'slider'
            ? t('Do the test first, then insert your result.')
            : t('Get into the start position with the phone in place, then calibrate.')}</p>
          <Button variant="primary" onClick={beginTest}>
            {test.kind === 'slider' ? t('Insert your result') : t('Calibrate start position')}
          </Button>
        </>}

        {phase === 'slider' && test.levels && <>
          <p className="sub">{t('Drag until the description matches your position.')}</p>
          <div className="assessment-slider" aria-live="polite">
            <strong>{pt ? test.levels[levelIdx].pt : test.levels[levelIdx].name}</strong>
            <span className="tag">{t('score {0}', test.levels[levelIdx].score)}</span>
          </div>
          <input type="range" min="0" max={test.levels.length - 1} step="1" value={levelIdx}
            aria-label={t('Insert your result')}
            onChange={e => setLevelIdx(Number(e.target.value))} style={{ width: '100%' }} />
          <div className="row">
            <Button variant="tinted" onClick={() => setPhase('instruct')}>{t('Back')}</Button>
            <Button variant="primary" onClick={confirmSlider}>{t('Save result')}</Button>
          </div>
        </>}

        {phase === 'measuring' && <>
          <div className="gyro-live" aria-live="polite">
            <span className="gyro-degrees">{Math.round(shownAngle)}°</span>
            <span className="sub">{t('of {0}° reference', test.referenceDeg)} · {t('score {0}', shownScore ?? 0)}</span>
            <progress max={test.referenceDeg} value={Math.min(shownAngle, test.referenceDeg)} style={{ width: '100%' }} />
            <p className="sub">{test.holdMs >= 3000
              ? t('Move the phone slowly and hold for 3 seconds — capture is automatic.')
              : t('Move slowly to your limit and hold for 2 seconds — capture is automatic.')}</p>
            {holdProgress > 0 && <>
              <progress max="1" value={holdProgress} style={{ width: '100%' }}
                aria-label={t('Hold still…')} />
              <p className="sub" role="status">{t('Hold still… {0}s',
                Math.max(0, ((test.holdMs || 2000) * (1 - holdProgress)) / 1000)
                  .toFixed(1).replace('.', pt ? ',' : '.'))}</p>
            </>}
          </div>
          {sensor === 'simulation' && <label className="gyro-sim">
            <span>{t('Simulated angle')}</span>
            <input type="range" min="0" max={test.referenceDeg + 20} value={simAngle}
              onChange={e => setSimAngle(Number(e.target.value))} />
          </label>}
          <div className="row">
            <Button variant="tinted" onClick={() => setPhase('instruct')}>{t('Recalibrate')}</Button>
            <Button variant="primary" onClick={() => captureGyro(shownAngle, sensor === 'simulation' ? 'simulation' : 'gyro')}>
              {t('Capture now')}
            </Button>
          </div>
        </>}

        {phase === 'captured' && captured && <>
          <p role="status">
            {typeof captured.degrees === 'number' && <><strong>{captured.degrees}°</strong> — </>}
            {t('score {0}', captured.score ?? 0)}
            {captured.method === 'simulation' && <> · {t('Simulation — not a real measurement')}</>}
          </p>
          <div className="row">
            <Button variant="tinted" onClick={() => { setCaptured(null); setPhase('instruct') }}>{t('Measure again')}</Button>
            <Button variant="primary" onClick={next}>
              {step < ASSESSMENT_TESTS.length - 1 ? t('Next') : t('Save assessment')}
            </Button>
          </div>
        </>}
      </Section>
      {error && <p className="intg-problem" role="alert">{error}</p>}
      <div className="row">
        <Button variant="tinted" onClick={() => setTaking(false)}>{t('Cancel')}</Button>
        {phase !== 'captured' && step < ASSESSMENT_TESTS.length - 1 &&
          <Button variant="tinted" onClick={() => { setPhase('instruct'); setStep(s => s + 1) }}>{t('Skip this area')}</Button>}
      </div>
    </> : <>
      {latest ? <>
        {saved && <p className="sub" role="status">{t('Assessment saved.')}</p>}
        <Section title={t('Your mobility profile')}>
          <div className="assessment-score">
            <div className="score-ring" style={{ '--score': latest.overall }} aria-hidden="true">
              <span className="score-ring-value">{latest.overall}</span>
              <span className="score-ring-label">{t('Overall score')}</span>
            </div>
            <div>
              <p><strong>{t('Overall score')}: {latest.overall}</strong> — {scoreBandLabel(scoreBand(latest.overall), lang)}</p>
              <p className="sub">{assessmentMethodLabel(latest, lang)}</p>
              {delta && <p className="sub">{t('Since your last assessment: {0}', fmtDelta(delta.overall))}</p>}
            </div>
          </div>
          {latest.regionScores && <div className="assessment-areas">
            {ASSESSMENT_GROUPS.map(g => {
              const score = latest.regionScores[g.id]
              if (typeof score !== 'number') return null
              const weak = latest.weakest === g.id
              return <div key={g.id} className={'assessment-area' + (weak ? ' assessment-weakest' : '')}>
                <span className="grow"><span className="tt">{assessmentGroupLabel(g.id, lang)}</span>
                  <ScoreBar score={score} /></span>
                <span className="tag">{score}{weak ? ` · ${t('Focus')}` : ''}</span>
              </div>
            })}
          </div>}
          {latest.weakest && <p className="sub" role="status">
            {t('Your weakest region is {0}. Your plans give it extra focus.', assessmentGroupLabel(latest.weakest, lang))}
          </p>}
          <div className="assessment-areas">
            {profileRows.map(row => {
              const score = latest.scores?.[row.id]
              if (typeof score !== 'number') return null
              const d = delta?.areas?.[row.id]
              const deg = latest.angles?.[row.id]
              return <div key={row.id} className="assessment-area">
                <span className="grow"><span className="tt">{row.label}</span>
                  <ScoreBar score={score} /></span>
                <span className="tag">{typeof deg === 'number' ? `${deg}° · ` : ''}{score}{d ? ` (${fmtDelta(d)})` : ''}</span>
              </div>
            })}
          </div>
          <p className="sub">{latest.date} · {t('Weakest areas get more time in your daily and weekly plans.')}</p>
        </Section>
        <div className="row">
          <Button variant="tinted" onClick={start}>{t('Retake the assessment')}</Button>
          <Button variant="primary" onClick={() => nav('/mobility')}>{t('Build mobility')}</Button>
        </div>
      </> : <>
        <Section title={t('Your mobility profile')}>
          <p className="sub">{t('No assessment yet.')}</p>
          <p className="sub">{t('Ten short tests — gyroscope and slider. It tracks your own evolution — it is not a clinical measurement.')}</p>
        </Section>
        <Button variant="primary" onClick={start}>{t('Take the assessment')}</Button>
      </>}
      {sorted.length > 1 && <Section title={t('History')}>
        {[...sorted].reverse().map(a => <div key={a.id} className="assessment-area">
          <span className="grow"><span className="tt">{a.date}</span>
            <span className="sub"> · {assessmentMethodLabel(a, lang)}</span></span>
          <span className="tag">{a.overall}</span>
        </div>)}
      </Section>}
    </>}
  </div>
}
