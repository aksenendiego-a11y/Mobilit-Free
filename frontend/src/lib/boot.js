import { registerPlugin } from '@capacitor/core'

// The boot screen in index.html: the user's stretching-silhouette GIF on the light
// background, markup and CSS only, so the web image's CSP needs no new hash. It goes
// the moment the app can draw, or on a script error before that, so it never lifts
// forever and never adds a wait of its own.
export function bootWait() {
  return 0
}

export function hideBoot(e) {
  const b = document.getElementById('boot')
  if (!b || b.dataset.leaving) return
  b.dataset.leaving = '1'
  setTimeout(() => {
    b.className = 'out'
    setTimeout(() => b.remove(), 260)
  }, bootWait())
}

// The phone's own launch screen stays up until the page has painted the boot screen, so the
// WebView starting up never shows as seconds of plain black (capacitor.config.json SplashScreen
// also drops it by itself after 8 s, should this never run).
export function handOverFromLaunchScreen() {
  try {
    if (!window.Capacitor?.isNativePlatform?.()) return
    registerPlugin('SplashScreen').hide({ fadeOutDuration: 180 }).catch(() => {})
  } catch { /* no plugin in this build: the launch screen goes on its own */ }
}
