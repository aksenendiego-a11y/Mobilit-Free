// "Avaliação de mobilidade": the Gowod-style scored self-test. One area
// at a time, each with a test movement from the retained catalogue and
// plain instructions in the user's language; the user rates how the test
// went (could not do it / with difficulty / with ease) and gets a 0–100
// score per area and overall. The profile is saved in the store
// (mobilityAssessments, newest last) so the daily planner can prioritize
// the lowest-scored areas and the user can see progress against the
// previous assessment. Reached from "Montar mobilidade" and at
// /mobility/assessment.
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { t, getLang, exerciseNameFor } from '../lib/i18n.js'
import { EXIDX } from '../lib/exercises.js'
import {
  ASSESSMENT_AREAS, ASSESSMENT_LEVELS, assessmentAreaInstructions,
  assessmentAreaLabel, assessmentDelta, assessmentLevelLabel,
  createAssessment, latestAssessment, scoreBand, scoreBandLabel,
} from '../lib/mobility-assessment.js'
import { Button, Section, Segmented } from '../components/ui.jsx'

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
  const [answers, setAnswers] = useState({})
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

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

  const start = () => {
    setAnswers({})
    setStep(0)
    setSaved(false)
    setError('')
    setTaking(true)
  }

  const save = () => {
    const record = createAssessment(answers)
    if (!record) { setError(t('Answer this test to continue.')); return }
    update(s => { s.mobilityAssessments = [...(s.mobilityAssessments || []), record] })
    setTaking(false)
    setSaved(true)
  }

  const testExercise = area ? EXIDX[area.test] : null

  return <div className="narrow mobility-page">
    <div className="hdr"><div><h1>{t('Mobility assessment')}</h1>
    <p className="sub">{t('Answer each test to get your mobility score.')}</p></div></div>

    {taking && area ? <>
      <Section title={t('Test {0} of {1}', step + 1, ASSESSMENT_AREAS.length)}>
        <h2>{assessmentAreaLabel(area, lang)}</h2>
        {testExercise && <p className="sub">{exerciseNameFor(testExercise)}</p>}
        <p>{assessmentAreaInstructions(area, lang)}</p>
        <Segmented options={ASSESSMENT_LEVELS.map(l => ({ value: l.value, label: assessmentLevelLabel(l, lang) }))}
          value={answers[area.id] ?? null} onChange={v => setAnswers(a => ({ ...a, [area.id]: v }))} />
      </Section>
      {error && <p className="intg-problem" role="alert">{error}</p>}
      <div className="row">
        {step > 0 && <Button variant="tinted" onClick={() => setStep(s => s - 1)}>{t('Back')}</Button>}
        {step < ASSESSMENT_AREAS.length - 1
          ? <Button variant="primary" disabled={answers[area.id] == null} onClick={() => setStep(s => s + 1)}>{t('Next')}</Button>
          : <Button variant="primary" disabled={answers[area.id] == null} onClick={save}>{t('Save assessment')}</Button>}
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
              {delta && <p className="sub">{t('Since your last assessment: {0}', fmtDelta(delta.overall))}</p>}
            </div>
          </div>
          <div className="assessment-areas">
            {ASSESSMENT_AREAS.map(a => {
              const score = latest.scores?.[a.id]
              if (typeof score !== 'number') return null
              const d = delta?.areas?.[a.id]
              return <div key={a.id} className="assessment-area">
                <span className="grow"><span className="tt">{assessmentAreaLabel(a, lang)}</span>
                  <ScoreBar score={score} /></span>
                <span className="tag">{score}{d ? ` (${fmtDelta(d)})` : ''}</span>
              </div>
            })}
          </div>
          <p className="sub">{latest.date}</p>
        </Section>
        <div className="row">
          <Button variant="tinted" onClick={start}>{t('Retake the assessment')}</Button>
          <Button variant="primary" onClick={() => nav('/mobility')}>{t('Build mobility')}</Button>
        </div>
      </> : <>
        <Section title={t('Your mobility profile')}>
          <p className="sub">{t('No assessment yet.')}</p>
        </Section>
        <Button variant="primary" onClick={start}>{t('Take the assessment')}</Button>
      </>}
    </>}
  </div>
}
