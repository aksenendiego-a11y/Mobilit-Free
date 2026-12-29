// What's new after an update, and the nudge that one is out (v1.4.6, the owner's idea).
//
// The notes travel inside the app, per version, through t(): an update brings its own words in
// every language and needs nothing from a server. Which version this device last saw is kept on
// the device (localStorage), not in the synced profile: a phone and a browser update apart, and
// each should say it once.
//
// Who sees the sheet: a device that ran an older version (it says so), or one from before this
// existed that already has workouts (an upgrade from 1.4.5). A fresh install has nothing to
// compare with and just notes the version.
import { t } from './i18n.js'
import { compareSemver } from './update.js'

const SEEN_KEY = 'gym_seen_version'
const NUDGE_KEY = 'gym_update_nudged'
const DAY_MS = 24 * 3600 * 1000

/** The top changes of a version, as { icon, text } rows. Functions, so t() reads the language
 *  at the moment the sheet opens. */
export const NOTES = {
  '1.5.19': () => [
    { icon: 'sparkles', text: t('Corrected photos and instructions for 10 exercises, checked against the reference execution.') },
  ],
  '1.5.18': () => [
    { icon: 'sparkles', text: t('Explanatory videos in every assessment test, and the gyroscope measurement now only saves after you hold still at your limit.') },
  ],
  '1.5.17': () => [
    { icon: 'sparkles', text: t('New mobility assessment with 10 tests: result slider, gyroscope straddle split and focus on your weakest region.') },
  ],
  '1.5.16': () => [
    { icon: 'sparkles', text: t('Complete catalogue: all 291 exercises now have start-to-finish photos.') },
  ],
  '1.5.15': () => [
    { icon: 'sparkles', text: t('282 exercises now have start-to-finish photos, and every exercise has its own step-by-step instructions.') },
  ],
  '1.5.14': () => [
    { icon: 'sparkles', text: t('Exercise photos now show the start and finish position, and ready-made ankle, hip, shoulder and athlete plans adapt their level to your mobility assessment.') },
  ],
  '1.5.13': () => [
    { icon: 'sparkles', text: t('The mobility assessment now explains each test in short numbered steps: where the phone goes, the position, the movement and when to stop. Same tests, same measurement.') },
  ],
  '1.5.12': () => [
    { icon: 'sparkles', text: t('The access-code screen is gone: the app opens directly, with your data and Settings kept.') },
  ],
  '1.5.11': () => [
    { icon: 'moon', text: t('Athletic dark now paints the main home card deep navy too, with dark inner cards and teal and lime accents. No more light blue card on the dark background.') },
  ],
  '1.5.10': () => [
    { icon: 'moon', text: t('Athletic dark is back as the app background on existing installs too. Pick another theme in Settings, Appearance and your choice stays.') },
  ],
  '1.5.9': () => [
    { icon: 'lock', text: t('Fixed the blank dark screen on opening: invite access and the Athletic dark theme show normally again.') },
  ],
  '1.5.8': () => [
    { icon: 'lock', text: t('Invite-only access: the app opens locked and only enters with an invite code or as administrator.') },
    { icon: 'moon', text: t('Athletic dark is now the default theme on new installs.') },
  ],
  '1.5.7': () => [
    { icon: 'sparkles', text: t('Generic labels: Before the workout, After the workout and Workout of the day.') },
    { icon: 'moon', text: t('New Athletic dark theme in Settings, Appearance, alongside light, dark and system.') },
    { icon: 'bolt', text: t('Workout movements now filter by equipment, with 20 dumbbell movements and search that accepts dumbell and halteres.') },
    { icon: 'info', text: t('Privacy policy is now in Settings, About and updates.') },
  ],
  '1.5.6': () => [
    { icon: 'athleteLift', text: t('Before and after the workout now show an athlete lifting the bar overhead.') },
    { icon: 'bolt', text: t('Opening from Before or After the workout shows only the Workout of the day tab.') },
  ],
  '1.5.5': () => [
    { icon: 'barbellFilled', text: t('Before and after the workout now show a proper barbell with plates on both sides.') },
  ],
  '1.5.4': () => [
    { icon: 'download', text: t('Check for updates now always asks again, so a release published while the app is open shows up right away.') },
  ],
  '1.5.3': () => [
    { icon: 'sparkles', text: t('Free Mobility everywhere: inherited names and links from the original project are gone from every screen.') },
    { icon: 'download', text: t('First update delivered inside the app from the new identity.') },
  ],
  '1.5.2': () => [
    { icon: 'download', text: t('Free Mobility now has its own app identity: it installs alongside other apps without conflict.') },
  ],
  '1.5.1': () => [
    { icon: 'pencil', text: t('Fixed clipped text in the mobility assessment card: smaller type, proper padding, nothing cut off at the edges.') },
  ],
  '1.5.0': () => [
    { icon: 'sparkles', text: t('New look: Sora type and a blue-to-teal gradient across the app.') },
    { icon: 'gauge', text: t('Mobility assessment measured with the phone gyroscope, area by area.') },
    { icon: 'play', text: t('Add your own video to each exercise, right above the session timer.') },
    { icon: 'download', text: t('Updates now arrive inside the app, from Settings, About & updates.') },
  ],
  '1.4.6': () => [
    { icon: 'dumbbell', text: t('Workouts open on the dumbbells you own. No more 30 kg when your rack stops at 28.') },
    { icon: 'pencil', text: t('Log a past workout by typing it out, the way it sits in your notes.') },
    { icon: 'flame', text: t('Your own warm-up ramp: set it once in Settings, every warm-up follows it.') },
    { icon: 'watch', text: t('Your watch asks a quick check-in before you start and hands you a medal at the end.') },
  ],
}

const base = v => String(v || '').replace(/^v/, '').split('+')[0].split('-')[0]
/** The notes for a version, or null when it has none. */
export const notesFor = version => (NOTES[base(version)] ? NOTES[base(version)]() : null)
/** The version whose notes Settings → About shows: this one, or the newest one before it that
 *  has notes (a patch without its own), or the newest of all on a build that names no version. */
export function latestNoted(version) {
  const all = Object.keys(NOTES).sort((a, b) => compareSemver(b, a))
  const v = base(version)
  if (NOTES[v]) return v
  return all.find(k => /^\d/.test(v) && compareSemver(k, v) <= 0) || all[0]
}

const read = (store, k) => { try { return store?.getItem(k) ?? null } catch { return null } }
const write = (store, k, v) => { try { store?.setItem(k, v) } catch { /* shown again next time, at worst */ } }
const storage = () => (typeof localStorage !== 'undefined' ? localStorage : null)

/**
 * Whether this start should show What's new for `version`, and it notes the version either way.
 * `S` is the profile: with no version seen before, workouts in it mean an upgrade.
 */
export function takeWhatsNew(S, version, store = storage()) {
  const v = base(version)
  if (!v || v === 'test') return false
  const seen = read(store, SEEN_KEY)
  if (seen && compareSemver(v, seen) <= 0) return false
  write(store, SEEN_KEY, v)
  if (!NOTES[v]) return false
  if (seen) return true
  return (S?.workouts?.length || 0) > 0
}

/**
 * Whether to say that `latest` is out: only a newer version, at most once a day, and a version
 * that was already mentioned is not mentioned again. Notes it when it says yes.
 */
export function takeUpdateNudge(latest, current, now = Date.now(), store = storage()) {
  const v = base(latest)
  if (!v || compareSemver(v, base(current)) <= 0) return false
  let last = null
  try { last = JSON.parse(read(store, NUDGE_KEY) || 'null') } catch { last = null }
  if (last?.v === v) return false
  if (Number.isFinite(last?.at) && now - last.at < DAY_MS) return false
  write(store, NUDGE_KEY, JSON.stringify({ v, at: now }))
  return true
}
