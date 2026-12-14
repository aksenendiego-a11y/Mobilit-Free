import { useNavigate } from 'react-router-dom'
import Icon from './Icon.jsx'
import MobilitySilhouette from './MobilitySilhouette.jsx'
import { t, getLang } from '../lib/i18n.js'
import { latestAssessment, scoreBand, scoreBandLabel, assessmentAreaLabel } from '../lib/mobility-assessment.js'
import { mobilityTimeSummary, weakestAssessmentArea, formatMobilityMinutes } from '../lib/mobility-dashboard.js'
import { todayISO, isoOf, weekStartOf, weekDayOffset } from '../lib/format.js'

// The mobility dashboard that opens Home: score first, then today's plan,
// mobility time and one-tap shortcuts into the builder and assessment.
// Inspired by mobility-first apps in general; the layout, words and data are
// this app's own. `planName`/`onPlan` reuse Home's today-row behaviour so
// starting, resuming or reviewing today works exactly as it did.
export default function MobilityDashboard({ S, planName = '', onPlan = null }) {
  const nav = useNavigate()
  const lang = getLang()
  const assessment = latestAssessment(S.mobilityAssessments || [])
  const band = assessment ? scoreBandLabel(scoreBand(assessment.overall), lang) : ''
  const weakest = weakestAssessmentArea(assessment)

  const today = new Date()
  const wkStart = new Date(today)
  wkStart.setDate(today.getDate() - weekDayOffset(today.getDay(), weekStartOf(S)))
  const time = mobilityTimeSummary(S.workouts, { todayIso: todayISO(), weekStartIso: isoOf(wkStart) })

  const score = assessment?.overall ?? null
  const ring = score == null ? 0 : Math.max(0, Math.min(100, score))

  return <section className="mobility-hero" aria-label={t('Your mobility profile')}>
    <div className="mobility-hero-top">
      <div className="mobility-hero-copy">
        <div className="mobility-eyebrow"><MobilitySilhouette /> {t('Move and recover')}</div>
        <h2>{t('Your mobility profile')}</h2>
        <p>{assessment
          ? <>{t('Overall score')}: <strong>{score}</strong>{band ? <> · {band}</> : null}</>
          : t('No assessment yet.')}</p>
        <button type="button" className="mobility-hero-link" onClick={() => nav('/mobility/assessment')}>
          {assessment ? t('See my assessment') : t('Take the assessment')} <Icon name="chevronRight" />
        </button>
      </div>
      <button type="button" className="score-ring" onClick={() => nav('/mobility/assessment')}
        aria-label={assessment ? t('Your mobility score: {0}', score) : t('Take the assessment')}
        style={{ '--score': ring }}>
        <span className="score-ring-value">{score ?? '–'}</span>
        <span className="score-ring-label">{t('Overall score')}</span>
      </button>
    </div>

    <div className="mobility-stats">
      <div className="mobility-stat">
        <span className="mobility-stat-icon"><Icon name="timer" /></span>
        <span className="mobility-stat-value">{formatMobilityMinutes(time.totalSeconds)}</span>
        <span className="mobility-stat-label">{t('Mobility time')}</span>
      </div>
      <div className="mobility-stat">
        <span className="mobility-stat-icon"><Icon name="calendar" /></span>
        <span className="mobility-stat-value">{formatMobilityMinutes(time.weekSeconds)}</span>
        <span className="mobility-stat-label">{t('This week')}</span>
      </div>
      <div className="mobility-stat">
        <span className="mobility-stat-icon"><Icon name="target" /></span>
        <span className="mobility-stat-value mobility-stat-area">{weakest ? assessmentAreaLabel(weakest.area, lang) : '–'}</span>
        <span className="mobility-stat-label">{t('Focus area')}</span>
      </div>
    </div>
    {!time.totalSeconds && <p className="mobility-empty">{t('No mobility time yet.')}</p>}

    <button type="button" className="mobility-plan" onClick={() => (onPlan ? onPlan() : nav('/mobility'))}>
      <span className="mobility-plan-icon"><Icon name="sparkles" /></span>
      <span className="mobility-plan-copy">
        <span className="mobility-plan-label">{t("Today's plan")}</span>
        <span className="mobility-plan-name">{planName || t('Build mobility')}</span>
      </span>
      <Icon name="chevronRight" className="chev" />
    </button>

    <div className="mobility-shortcuts">
      <button type="button" onClick={() => nav('/mobility?mode=daily')}>
        <MobilitySilhouette /><span>{t('Daily mobility')}</span>
      </button>
      {/* Cross of the day: an athlete lifting the bar overhead, white like the
          stethoscope so it reads on the gradient (the shortcuts sit on the hero).
          from=wod makes the builder show only the Cross tab. */}
      <button type="button" onClick={() => nav('/mobility?mode=cross&phase=pre&from=wod')}>
        <Icon name="athleteLift" size={30} style={{ color: '#fff' }} /><span>{t('Before the workout')}</span>
      </button>
      <button type="button" onClick={() => nav('/mobility?mode=cross&phase=post&from=wod')}>
        <Icon name="athleteLift" size={30} style={{ color: '#fff' }} /><span>{t('After the workout')}</span>
      </button>
      <button type="button" onClick={() => nav('/mobility/assessment')}>
        <Icon name="stethoscope" style={{ color: '#fff' }} /><span>{t('Mobility assessment')}</span>
      </button>
    </div>
  </section>
}
