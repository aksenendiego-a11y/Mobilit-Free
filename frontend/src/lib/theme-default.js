// Athletic dark became the Free Mobility default in 1.5.8, but profiles saved
// before that carry theme:'light' (the old default) in their saved copy, so
// the new DEF default never reached existing installs and the app came back
// light. Migrate that saved light theme to athletic exactly once: the flag
// records the migration, and any theme picked afterwards in Settings (light
// included) is an explicit choice that this never overrides again. Dark and
// system choices are left alone.
export function migrateAthleticTheme(state) {
  if (!state || typeof state !== 'object') return state
  if (state.themeAthleticDefault) return state
  if (!state.theme || state.theme === 'light') state.theme = 'athletic'
  state.themeAthleticDefault = true
  return state
}
