import { useEffect, useState } from 'react'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { exOr } from '../lib/exercises.js'
import { exerciseNameClass, exerciseNameFor, t } from '../lib/i18n.js'
import { fmtDate } from '../lib/format.js'
import { lastEntryFor, pinnedNoteFor } from '../lib/history.js'
import { isSideSet } from '../lib/workout-model.js'
import { exerciseDetailSheet, exerciseHistorySheet, exerciseNoteSheet, menuSheet } from '../sheets.jsx'
import Icon from '../components/Icon.jsx'
import Media, { YouTubeButton } from '../components/Media.jsx'
import { GuidedOwnVideo } from '../components/OwnExerciseMedia.jsx'
import { Button } from '../components/ui.jsx'
import './FocusView.css'
import { youtubeSearchUrl } from '../lib/youtube.js'
import { openExternal } from '../components/CustomMedia.jsx'

// Mobilit-Free fork: the guided session is exercise + execution timer only. Load, reps,
// effort, plates, drop/cluster sets and progression were removed with the rest of the
// weightlifting surface; a set here is one timed round (the work timer in RestTimer.jsx
// counts it, with pause), then Complete / Skip moves on. Old sessions keep their data:
// nothing here reads or writes w/r, and completing writes sec through the timer path.

const firstIncomplete = entry => {
  const index = entry.sets.findIndex(set => !set.done)
  return index < 0 ? Math.max(0, entry.sets.length - 1) : index
}

const clampSet = (entry, index) => Math.min(Math.max(index, 0), Math.max(0, entry.sets.length - 1))

export default function FocusView({
  entryIdx, unit, onToggle, onToggleSide, onStartTimed,
  onSwap, onRemoveExercise, busy, onSelectEntry, onAdvanceUnit, pointerEpoch,
}) {
  const S = useStore(state => state.S)
  const entry = S.active.entries[entryIdx]
  const ex = exOr(entry.id)
  const last = lastEntryFor(S, entry.id)
  const pinnedNote = pinnedNoteFor(S, entry.id)
  const [pointerState, setPointerState] = useState(() => ({ epoch: pointerEpoch, pointers: new Map() }))
  const pointers = pointerState.epoch === pointerEpoch ? pointerState.pointers : new Map()
  const stored = pointers.get(entryIdx)
  const setIdx = clampSet(entry, Number.isInteger(stored) ? stored : firstIncomplete(entry))
  const set = entry.sets[setIdx]
  const firstOpenSet = firstIncomplete(entry)
  const locked = !set.done && setIdx > firstOpenSet
  const readOnly = set.done || locked
  const sec = set.sec || entry.target?.sec || 45
  const yt = youtubeSearchUrl(ex, exerciseNameFor(ex))
  const nextEntry = S.active.entries[entryIdx + 1]
  const nextEx = nextEntry ? exOr(nextEntry.id) : null

  const selectSet = index => setPointerState(current => {
    const next = new Map(current.epoch === pointerEpoch ? current.pointers : [])
    next.set(entryIdx, clampSet(entry, index))
    return { epoch: pointerEpoch, pointers: next }
  })
  // Holds that run themselves (lib/auto-holds.js): follow the set the chain is counting.
  const autoAt = useUI(s => {
    const o = s.countIn?.owner || (s.work?.auto ? s.work.owner : null)
    return o && o.idx === entryIdx ? o.i : null
  })
  useEffect(() => { if (autoAt != null && autoAt !== setIdx) selectSet(autoAt) }, [autoAt])

  const clearPointer = index => setPointerState(current => {
    if (current.epoch !== pointerEpoch) return { epoch: pointerEpoch, pointers: new Map() }
    if (!current.pointers.has(index)) return current
    const next = new Map(current.pointers)
    next.delete(index)
    return { epoch: pointerEpoch, pointers: next }
  })

  const onProgress = ({ unitDone }) => {
    const active = useStore.getState().S.active
    if (!active) return
    if (unitDone) {
      onAdvanceUnit()
      const nextEntryIdx = useStore.getState().S.active?.cur
      if (nextEntryIdx !== entryIdx) clearPointer(nextEntryIdx)
    } else if (unit.length === 1) selectSet(setIdx + 1)
    else clearPointer(active.cur)
  }

  const complete = () => {
    if (!isSideSet(set)) return onToggle(setIdx, onProgress)
    const sides = set.done ? ['L', 'R'] : ['L', 'R'].filter(side => !set.sides[side].done)
    sides.forEach((side, index) => onToggleSide(setIdx, side, index === sides.length - 1 ? onProgress : undefined))
  }

  const openExerciseMenu = () => menuSheet({
    title: exerciseNameFor(ex),
    titleClass: exerciseNameClass(ex),
    sections: [
      { items: [
        { icon: 'note', label: entry.note ? t('Edit note') : t('Add note'), onClick: () => exerciseNoteSheet(entryIdx) },
        { icon: 'swap', label: t('Swap exercise'), onClick: onSwap, disabled: busy },
        { icon: 'history', label: t('History'), onClick: () => exerciseHistorySheet(entry.id) },
        yt && { icon: 'play', label: t('Watch on YouTube'), sub: t('Opens a search for good form'), onClick: () => openExternal(yt) },
      ] },
      { items: [
        { icon: 'trash', label: t('Remove exercise'), onClick: onRemoveExercise, danger: true, disabled: busy },
      ] },
    ],
  })

  return <div className="focus-view" data-testid="focus-view">
    <div className="focus-card">
      <header className="focus-card-header">
        <h2 className={exerciseNameClass(ex)}>{exerciseNameFor(ex)}</h2>
        <button className="iconbtn" aria-label={t('Details')} onClick={() => exerciseDetailSheet(ex)}><Icon name="info" /></button>
        <button className="iconbtn" aria-label={t('More')} onClick={openExerciseMenu}><Icon name="more" /></button>
      </header>

      {/* The user's own recorded video for this exercise, above the timer;
          Media below keeps the catalogue animation (hideOwn avoids showing
          the same file twice). */}
      <GuidedOwnVideo ex={ex} />
      <Media ex={ex} hideOwn />

      <div className="focus-context">
        <div className="focus-tags">
          {(ex.tg || ex.bp) && <span className="tag">{t(ex.tg || ex.bp)}</span>}
          {ex.cat && <span className="tag">{t(ex.cat)}</span>}
          {isSideSet(set) && <span className="tag acc">{t('Per side')}</span>}
        </div>
        {entry.target?.note && <div className="focus-note">{entry.target.note}</div>}
        {pinnedNote && <div className="focus-note pinned"><Icon name="flag" />{t('From {0}:', fmtDate(pinnedNote.d, true))} {pinnedNote.note}</div>}
        {entry.note && <div className="focus-note">{entry.note}</div>}
        {last && <div className="focus-last">{t('Last time')} · {fmtDate(last.d)}</div>}
      </div>

      <div className="focus-prescription">
        <span className="focus-badge focus-progress">{setIdx + 1}/{entry.sets.length}</span>
        <span className="focus-badge">{t('{0}s hold', sec)}</span>
      </div>
      {locked && <p className="focus-lock-note" role="status">{t('Complete set {0} to edit this one.', firstOpenSet + 1)}</p>}

      <div data-testid="focus-set" data-tour="set" className={'focus-set' + (set.done ? ' complete' : '') + (locked ? ' locked' : '')}>
        <div className="focus-timed">
          <strong>{t('{0}s hold', sec)}</strong>
          <Button icon="play" aria-label={`${exerciseNameFor(ex)}: ${t('Start set')}`} disabled={readOnly || busy}
            onClick={() => onStartTimed(setIdx, onProgress)}>{t('Start')}</Button>
        </div>
      </div>

      {yt && <div style={{ display: 'flex', justifyContent: 'center', marginTop: 12 }}><YouTubeButton url={yt} large /></div>}
      {nextEx && <div className="focus-next">{t('Next')}: <span className={exerciseNameClass(nextEx)}>{exerciseNameFor(nextEx)}</span></div>}

      <Button variant="primary" icon="check" data-tour="tick" aria-label={t('Complete set')} onClick={complete}>{set.done ? t('Completed') : t('Complete')}</Button>
      <div className="focus-secondary">
        <button className="focus-skip" aria-label={t('Skip set')} disabled={setIdx >= entry.sets.length - 1 && !nextEntry}
          onClick={() => { if (setIdx < entry.sets.length - 1) selectSet(setIdx + 1); else onSelectEntry(entryIdx + 1) }}>
          <Icon name="play" />{t('Skip')}
        </button>
      </div>
    </div>

    <footer className="focus-pager">
      <button aria-label={t('Previous set')} disabled={setIdx === 0} onClick={() => selectSet(setIdx - 1)}><Icon name="chevronLeft" /></button>
      <div className="focus-dots">
        {entry.sets.map((row, index) => <button key={index} aria-label={t('Set {0}', index + 1)}
          className={(index === setIdx ? 'active ' : '') + (row.done ? 'done' : '')}
          onClick={() => selectSet(index)} />)}
      </div>
      <button aria-label={t('Next set')} disabled={setIdx === entry.sets.length - 1} onClick={() => selectSet(setIdx + 1)}><Icon name="chevronRight" /></button>
    </footer>
  </div>
}
