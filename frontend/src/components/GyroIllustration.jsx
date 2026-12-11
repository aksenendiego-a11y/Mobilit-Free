// Simple own-drawn diagrams for the gyroscope assessment: where the
// phone rests (teal rectangle) and which way the segment moves (dashed
// arc + arrow). One pose per area, drawn as code — no third-party art.
const INK = 'var(--label, #17374d)'
const PHONE = '#0e93a8'
const MOVE = '#2478c8'

function Phone({ x, y, rotate = 0 }) {
  return <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
    <rect x="-7" y="-13" width="14" height="26" rx="3.5" fill={PHONE} stroke="#fff" strokeWidth="1.6" />
    <rect x="-4.5" y="-9.5" width="9" height="17" rx="1.6" fill="#dff4f8" />
    <circle cx="0" cy="10.2" r="1.5" fill="#fff" />
  </g>
}

function Limb({ points }) {
  return <polyline points={points} fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
}
function Head({ cx, cy }) {
  return <circle cx={cx} cy={cy} r="10" fill="none" stroke={INK} strokeWidth="5" />
}
function Ground({ y = 126 }) {
  return <line x1="8" y1={y} x2="192" y2={y} stroke={INK} strokeWidth="2.5" strokeLinecap="round" opacity=".45" />
}
function Wall({ x }) {
  return <g stroke={INK} strokeWidth="2.5" opacity=".45">
    <line x1={x} y1="8" x2={x} y2="126" />
    {[26, 52, 78, 104].map(y => <line key={y} x1={x} y1={y} x2={x + (x < 100 ? -9 : 9)} y2={y - 9} />)}
  </g>
}
function Arc({ d }) {
  return <g fill="none" stroke={MOVE} strokeWidth="3" strokeLinecap="round">
    <path d={d} strokeDasharray="1 7" />
  </g>
}
function Arrow({ x, y, rotate }) {
  return <path d="M0 -7 L6 5 L-6 5 Z" transform={`translate(${x} ${y}) rotate(${rotate})`} fill={MOVE} />
}

const POSES = {
  // Standing, straight arm raised forward/up, phone in hand.
  ombro: <>
    <Ground />
    <Head cx="78" cy="34" />
    <Limb points="78,46 78,84" />
    <Limb points="78,84 66,124" />
    <Limb points="78,84 92,124" />
    <Limb points="78,54 62,82" />
    <Limb points="78,54 122,22" />
    <Arc d="M96 92 A52 52 0 0 0 124 30" />
    <Arrow x="126" y="24" rotate="38" />
    <Phone x="132" y="16" rotate="52" />
  </>,
  // Back to wall, both arms overhead, phone between hands.
  overhead: <>
    <Ground />
    <Wall x="52" />
    <Head cx="74" cy="46" />
    <Limb points="74,58 74,90" />
    <Limb points="74,90 66,124" />
    <Limb points="74,90 86,124" />
    <Limb points="74,64 60,28" />
    <Limb points="74,64 88,28" />
    <Arc d="M112 78 A46 46 0 0 0 88 34" />
    <Arrow x="84" y="28" rotate="-24" />
    <Phone x="75" y="16" rotate="-6" />
  </>,
  // Lying, knee to chest, phone flat on thigh; other leg straight.
  quadril: <>
    <Ground y="112" />
    <Head cx="34" cy="98" />
    <Limb points="44,104 96,106" />
    <Limb points="96,106 168,108" />
    <Limb points="96,106 68,66 102,56" />
    <Limb points="52,106 80,78" />
    <Arc d="M148 96 A54 54 0 0 0 66 60" />
    <Arrow x="62" y="58" rotate="-80" />
    <Phone x="82" y="86" rotate="-34" />
  </>,
  // Lying, straight leg raised, phone flat on shin.
  cadeia: <>
    <Ground y="112" />
    <Head cx="34" cy="98" />
    <Limb points="44,104 96,106" />
    <Limb points="96,106 170,108" />
    <Limb points="96,106 138,44" />
    <Limb points="52,106 82,100" />
    <Arc d="M152 100 A62 62 0 0 0 142 48" />
    <Arrow x="140" y="42" rotate="-34" />
    <Phone x="126" y="66" rotate="-56" />
  </>,
  // Facing wall, knee drives forward over toes, phone on shin.
  tornozelo: <>
    <Ground />
    <Wall x="176" />
    <Head cx="96" cy="30" />
    <Limb points="96,42 98,78" />
    <Limb points="98,78 68,94 62,124" />
    <Limb points="98,78 130,90 134,122" />
    <Limb points="97,52 122,64" />
    <Limb points="97,52 74,72" />
    <line x1="122" y1="124" x2="152" y2="124" stroke={INK} strokeWidth="6" strokeLinecap="round" />
    <Arc d="M112 108 A34 34 0 0 1 140 96" />
    <Arrow x="146" y="92" rotate="72" />
    <Phone x="133" y="104" rotate="6" />
  </>,
  // Seated front view, hips locked, phone on chest, trunk rotates.
  toracica: <>
    <Ground y="122" />
    <Head cx="100" cy="30" />
    <Limb points="100,42 100,82" />
    <Limb points="100,82 72,96 70,120" />
    <Limb points="100,82 128,96 130,120" />
    <Limb points="100,52 66,74 90,64" />
    <Limb points="100,52 134,74 110,64" />
    <Arc d="M58 44 A52 40 0 0 1 142 44" />
    <Arrow x="146" y="48" rotate="104" />
    <Phone x="100" y="62" rotate="0" />
  </>,
}

export default function GyroIllustration({ areaId, title }) {
  const pose = POSES[areaId]
  if (!pose) return null
  return <svg className="gyro-illustration" viewBox="0 0 200 140" role="img" aria-label={title || areaId}>
    {pose}
  </svg>
}
