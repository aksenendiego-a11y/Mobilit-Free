// Reviewed catalogue IDs only: names alone also match stretches, holds and different movements.
// shortcut: unclassified movements use a labelled muscle/type fallback; extend families after review.
// Mobilit-Free fork: every family of the strength catalogue pointed at an exercise this app no
// longer ships, so the table held only dead ids. Rebuilt from the retained catalogue — the same
// movement under different equipment, and the squat-mobility variants — all sharing one target
// muscle, which is what suggestedSubstitutes requires of a sibling.
export const SUBSTITUTE_FAMILIES = {
  'jefferson curl': ['10857', '7329'],
  'squat mobility': ['2988', '2989', '3500', '10551', '6139'],
}

const familyOf = new Map(Object.entries(SUBSTITUTE_FAMILIES).flatMap(([family, ids]) => ids.map(id => [id, family])))

// The caller applies equipment/search filters and favourite order before asking for suggestions.
export function suggestedSubstitutes(list, exercise) {
  const family = !exercise?.custom && familyOf.get(exercise?.id)
  if (!family || !exercise.tg) return []
  return list.filter(candidate => !candidate.custom && candidate.id !== exercise.id &&
    candidate.tg === exercise.tg && familyOf.get(candidate.id) === family).slice(0, 3)
}

// Prefer the same type and primary muscle, then related muscles, then a labelled type change.
export function relatedSubstitutes(list, exercise) {
  if (!exercise?.tg || !exercise.cat) return []
  const candidates = list.filter(candidate => candidate.id !== exercise.id)
  const sameType = candidates.filter(candidate => candidate.cat === exercise.cat)
  const sameMuscle = sameType.filter(candidate => candidate.tg === exercise.tg)
  if (sameMuscle.length) return sameMuscle.slice(0, 3)
  const muscles = new Set([exercise.tg, exercise.mg, ...(exercise.sm || [])].filter(Boolean))
  const related = sameType.filter(candidate => [candidate.tg, candidate.mg, ...(candidate.sm || [])].some(muscle => muscle && muscles.has(muscle)))
  return (related.length ? related : candidates.filter(candidate => candidate.tg === exercise.tg)).slice(0, 3)
}
