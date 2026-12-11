// "Avaliação de mobilidade": gyroscope-only assessment. The phone is the
// inclinometer — per area the user calibrates in the start position,
// moves to the limit and holds ~2 s (auto-capture, or the capture
// button); the measured angle becomes the area score. If no sensor
// answers (desktop browser, permission denied), a clearly labelled
// simulation slider stands in and the saved record is tagged
// 'simulation', never presented as a real measurement. Legacy manual
// assessments stay readable in the profile/history. Reached from
// "Montar mobilidade" and at /mobility/assessment.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { t, getLang } from '../lib/i18n.js'
import {
  ASSESSMENT_AREAS, angleBetweenOrientations, assessmentAreaAvoid,
  assessmentAreaInstructions, assessmentAreaLabel, assessmentAreaPhone,
  assessmentDelta, assessmentMethodLabel, createGyroAssessment,
  initialHoldState, latestAssessment, scoreBand, scoreBandLabel,
  scoreFromAngle, updateHold,
} from '../lib/mobility-assessment.js'
import { vibrate } from '../lib/sound.js'
import { Button, Section } from '../components/ui.jsx'
import GyroIllustration from '../components/GyroIllustration.jsx'

const fmtDelta = d => (d > 0 ? `+${d}` : `${d}`)

function ScoreBar({ score }) {
  return <progress max="100" value={score} aria-label={`${score}/100`} style={{ width: '100%' }}>{score}/100</progress>
}

export default function MobilityAssessment() {
  const nav = useNavigate()
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const [taking, setTaking] = useState(false)
  const [step, setStep] = useState(0)
  const [phase, setPhase] = useState('instruct') // instruct | measuring | captured
  const [measurements, setMeasurements] = useState({})
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [sensor, setSensor] = useState('unknown') // unknown | live | simulation
  const [liveAngle, setLiveAngle] = useState(0)
  const [simAngle, setSimAngle] = useState(0)
  const [capturedDeg, setCapturedDeg] = useState(null)

  const lang = getLang()
  const assessments = S.mobilityAssessments || []
  const sorted = useMemo(() => [...assessments]
    .filter(a => a && typeof a.overall === 'number')
    .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')) || (a.createdAt || 0) - (b.createdAt || 0)),
  [assessments])
  const latest = latestAssessment(assessments)
  const previous = sorted.length > 1 ? sorted[sorted.length - 2] : null
  const delta = assessmentDelta(previous, latest)
  const area = ASSESSMENT_AREAS[step]

  const readingRef = useRef(null)
  const calibrationRef = useRef(null)
  const holdRef = useRef(initialHoldState())
  const phaseRef = useRef(phase)
  phaseRef.current = phase
  const sensorRef = useRef(sensor)
  sensorRef.current = sensor

  const capture = (degrees, method) => {
    if (!area || degrees == null) return
    setCapturedDeg(Math.round(degrees))
    setMeasurements(m => ({ ...m, [area.id]: { degrees: Math.round(degrees), method } }))
    setPhase('captured')
    try { vibrate([80, 40, 80]) } catch { /* no vibration here */ }
  }
  const captureRef = useRef(capture)
  captureRef.current = capture

  // Sensor listener for the whole run. A reading with real axes marks
  // the sensor live; silence for 3 s after starting falls back to the
  // labelled simulation.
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
          const { state, captured } = updateHold(holdRef.current, angle, performance.now())
          holdRef.current = state
          if (captured != null) captureRef.current(captured, 'gyro')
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

  // Simulation hold-to-capture mirrors the sensor path.
  useEffect(() => {
    if (phase !== 'measuring' || sensor !== 'simulation') return undefined
    holdRef.current = initialHoldState()
    const started = performance.now()
    const id = setInterval(() => {
      const { state, captured } = updateHold(holdRef.current, simAngle, performance.now())
      holdRef.current = state
      if (captured != null && performance.now() - started > 300) {
        clearInterval(id)
        captureRef.current(captured, 'simulation')
      }
    }, 120)
    return () => clearInterval(id)
  }, [phase, sensor, simAngle])

  const start = async () => {
    setMeasurements({})
    setStep(0)
    setPhase('instruct')
    setSaved(false)
    setError('')
    setSensor('unknown')
    setCapturedDeg(null)
    calibrationRef.current = null
    // iOS asks permission for motion sensors; Android/Capacitor do not.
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

  const calibrate = () => {
    setError('')
    holdRef.current = initialHoldState()
    setLiveAngle(0)
    setSimAngle(0)
    if (sensor === 'live') {
      if (!readingRef.current) { setError(t('Waiting for the gyroscope… hold the start position.')); return }
      calibrationRef.current = readingRef.current
    }
    setPhase('measuring')
  }

  const next = () => {
    setCapturedDeg(null)
    calibrationRef.current = null
    if (step < ASSESSMENT_AREAS.length - 1) {
      setStep(s => s + 1)
      setPhase('instruct')
    } else {
      const record = createGyroAssessment(measurements)
      if (!record) { setError(t('Measure at least one area to save.')); return }
      update(s => { s.mobilityAssessments = [...(s.mobilityAssessments || []), record] })
      setTaking(false)
      setSaved(true)
    }
  }

  const shownAngle = sensor === 'simulation' ? simAngle : liveAngle
  const shownScore = area ? scoreFromAngle(area.id, phase === 'captured' ? capturedDeg : shownAngle) : null

  return <div className="narrow mobility-page">
    <div className="hdr"><div><h1>{t('Mobility assessment')}</h1>
    <p className="sub">{t('Measured with the gyroscope: calibrate, move to your limit and hold for 2 seconds.')}</p></div></div>

    {taking && area ? <>
      <Section title={t('Test {0} of {1}', step + 1, ASSESSMENT_AREAS.length)}>
        <h2>{assessmentAreaLabel(area, lang)}</h2>
        <GyroIllustration areaId={area.id} title={assessmentAreaLabel(area, lang)} />
        <p><strong>{t('Phone:')}</strong> {assessmentAreaPhone(area, lang)}</p>
        <p>{assessmentAreaInstructions(area, lang)}</p>
        <p className="sub">{assessmentAreaAvoid(area, lang)}</p>
        <p className="sub">{t('Reference: {0}°. Stop if it hurts — never force the movement.', area.referenceDeg)}</p>

        {sensor === 'simulation' && <p className="intg-problem" role="status">
          {t('Simulation — not a real measurement. No gyroscope answered on this device, so use the slider to see how the test works.')}
        </p>}
        {sensor === 'unknown' && phase === 'instruct' && <p className="sub" role="status">{t('Checking the gyroscope…')}</p>}

        {phase === 'instruct' && <>
          <p className="sub">{t('Get into the start position with the phone in place, then calibrate.')}</p>
          <Button variant="primary" onClick={calibrate}>{t('Calibrate start position')}</Button>
        </>}

        {phase === 'measuring' && <>
          <div className="gyro-live" aria-live="polite">
            <span className="gyro-degrees">{Math.round(shownAngle)}°</span>
            <span className="sub">{t('of {0}° reference', area.referenceDeg)} · {t('score {0}', shownScore ?? 0)}</span>
            <progress max={area.referenceDeg} value={Math.min(shownAngle, area.referenceDeg)} style={{ width: '100%' }} />
            <p className="sub">{t('Move slowly to your limit and hold for 2 seconds — capture is automatic.')}</p>
          </div>
          {sensor === 'simulation' && <label className="gyro-sim">
            <span>{t('Simulated angle')}</span>
            <input type="range" min="0" max={area.referenceDeg + 20} value={simAngle}
              onChange={e => setSimAngle(Number(e.target.value))} />
          </label>}
          <div className="row">
            <Button variant="tinted" onClick={() => setPhase('instruct')}>{t('Recalibrate')}</Button>
            <Button variant="primary" onClick={() => capture(shownAngle, sensor === 'simulation' ? 'simulation' : 'gyro')}>
              {t('Capture now')}
            </Button>
          </div>
        </>}

        {phase === 'captured' && <>
          <p role="status"><strong>{capturedDeg}°</strong> — {t('score {0}', shownScore ?? 0)}
            {measurements[area.id]?.method === 'simulation' && <> · {t('Simulation — not a real measurement')}</>}</p>
          <div className="row">
            <Button variant="tinted" onClick={() => { setCapturedDeg(null); setPhase('instruct') }}>{t('Measure again')}</Button>
            <Button variant="primary" onClick={next}>
              {step < ASSESSMENT_AREAS.length - 1 ? t('Next') : t('Save assessment')}
            </Button>
          </div>
        </>}
      </Section>
      {error && <p className="intg-problem" role="alert">{error}</p>}
      <div className="row">
        <Button variant="tinted" onClick={() => setTaking(false)}>{t('Cancel')}</Button>
        {phase !== 'captured' && step < ASSESSMENT_AREAS.length - 1 &&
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
          <div className="assessment-areas">
            {ASSESSMENT_AREAS.map(a => {
              const score = latest.scores?.[a.id]
              if (typeof score !== 'number') return null
              const d = delta?.areas?.[a.id]
              const deg = latest.angles?.[a.id]
              return <div key={a.id} className="assessment-area">
                <span className="grow"><span className="tt">{assessmentAreaLabel(a, lang)}</span>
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
          <p className="sub">{t('Six short gyroscope tests, one per area. It tracks your own evolution — it is not a clinical measurement.')}</p>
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
