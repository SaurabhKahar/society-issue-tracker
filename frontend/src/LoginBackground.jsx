const GROUND_Y = 620;
const WALK_Y = 636;
const LAMP_TOP = 540;

const BUILDINGS = [
  { x: 40, w: 120, h: 260, color: '#6366f1' },
  { x: 180, w: 90, h: 180, color: '#8b5cf6' },
  { x: 290, w: 140, h: 330, color: '#4f46e5' },
  { x: 450, w: 100, h: 210, color: '#a78bfa' },
  { x: 680, w: 130, h: 300, color: '#7c3aed' },
  { x: 830, w: 100, h: 200, color: '#6366f1' },
  { x: 950, w: 140, h: 280, color: '#8b5cf6' },
  { x: 1110, w: 80, h: 170, color: '#a78bfa' },
];

const TREES = [170, 440, 570, 650, 940, 1100];
const LAMPS = [90, 330, 590, 860, 1120];

const CLOUDS = [
  { y: 90, scale: 1, duration: 70, delay: -10 },
  { y: 170, scale: 0.7, duration: 95, delay: -50 },
  { y: 50, scale: 0.8, duration: 85, delay: -30 },
];

// Cars: same speed within a lane, so they never overlap
const CARS = [
  { color: '#ef4444', dir: 'right', y: 690, scale: 1.25, duration: 16, delay: -2 },
  { color: '#facc15', dir: 'right', y: 690, scale: 1.25, duration: 16, delay: -8 },
  { color: '#8b5cf6', dir: 'right', y: 690, scale: 1.25, duration: 16, delay: -13 },
  { color: '#38bdf8', dir: 'left', y: 662, scale: 1, duration: 20, delay: -4 },
  { color: '#f8fafc', dir: 'left', y: 662, scale: 1, duration: 20, delay: -13 },
];

const PEOPLE = [
  { color: '#ec4899', skin: '#fcd34d', dir: 'right', duration: 55, delay: -5, scale: 1.3 },
  { color: '#a855f7', skin: '#e0b08a', dir: 'right', duration: 55, delay: -4, scale: 0.95 },
  { color: '#14b8a6', skin: '#f5c6a0', dir: 'left', duration: 70, delay: -30, scale: 1.3 },
  { color: '#f97316', skin: '#d9a37a', dir: 'right', duration: 80, delay: -45, scale: 1.3 },
  { color: '#3b82f6', skin: '#fcd34d', dir: 'left', duration: 60, delay: -10, scale: 1.3 },
  { color: '#22c55e', skin: '#f5c6a0', dir: 'left', duration: 90, delay: -70, scale: 1.3 },
  { color: '#ef4444', skin: '#d9a37a', dir: 'right', duration: 75, delay: -20, scale: 1.3 },
];

// Same "random" numbers every time, so things don't change on re-render
function seeded(n) {
  const x = Math.sin(n * 9999) * 10000;
  return x - Math.floor(x);
}

const STARS = Array.from({ length: 45 }, (_, i) => ({
  x: seeded(i * 7 + 1) * 1200,
  y: seeded(i * 7 + 2) * 380,
  r: 0.8 + seeded(i * 7 + 3) * 1.4,
  duration: 2 + seeded(i * 7 + 4) * 3,
  delay: seeded(i * 7 + 5) * 4,
}));

function Windows({ building, index }) {
  const cols = Math.floor((building.w - 12) / 22);
  const rows = Math.floor((building.h - 24) / 32);
  const top = GROUND_Y - building.h;
  const items = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const n = index * 1000 + r * 50 + c;
      const blinks = seeded(n) > 0.7;
      items.push(
        <rect
          key={n}
          x={building.x + 10 + c * 22}
          y={top + 16 + r * 32}
          width="12"
          height="18"
          rx="2"
          className={blinks ? 'win blink' : 'win'}
          style={
            blinks
              ? {
                  animationDuration: `${4 + seeded(n + 1) * 6}s`,
                  animationDelay: `${seeded(n + 2) * 5}s`,
                }
              : undefined
          }
        />
      );
    }
  }
  return <>{items}</>;
}

function Cloud({ y, scale, duration, delay }) {
  return (
    <g className="cloud" style={{ animationDuration: `${duration}s`, animationDelay: `${delay}s` }}>
      <g transform={`translate(0 ${y}) scale(${scale})`}>
        <ellipse cx="0" cy="0" rx="50" ry="22" fill="white" opacity="0.85" />
        <ellipse cx="35" cy="-12" rx="34" ry="22" fill="white" opacity="0.85" />
        <ellipse cx="-30" cy="-8" rx="28" ry="18" fill="white" opacity="0.85" />
      </g>
    </g>
  );
}

function Tree({ x }) {
  return (
    <g>
      <rect x={x - 4} y={GROUND_Y - 36} width="8" height="40" fill="#78350f" />
      <g className="tree-top">
        <circle cx={x} cy={GROUND_Y - 52} r="26" fill="#16a34a" />
        <circle cx={x - 14} cy={GROUND_Y - 38} r="18" fill="#22c55e" />
        <circle cx={x + 14} cy={GROUND_Y - 38} r="18" fill="#22c55e" />
      </g>
    </g>
  );
}

function LampPole({ x }) {
  return (
    <g fill="#334155">
      <rect x={x - 2} y={LAMP_TOP} width="4" height={WALK_Y - LAMP_TOP + 2} />
      <rect x={x - 2} y={LAMP_TOP} width="16" height="3" />
      <rect x={x + 10} y={LAMP_TOP + 1} width="9" height="6" rx="2" fill="#475569" />
    </g>
  );
}

function LampLight({ x, index }) {
  const cx = x + 14;
  return (
    <g className="night-on">
      <g
        className="lamp-flicker"
        style={{
          animationDuration: `${3 + seeded(index + 11) * 4}s`,
          animationDelay: `${-seeded(index + 21) * 5}s`,
        }}
      >
        <polygon
          points={`${cx - 5},548 ${cx + 5},548 ${cx + 55},640 ${cx - 55},640`}
          fill="#fde68a"
          opacity="0.12"
        />
        <ellipse cx={cx} cy="640" rx="70" ry="12" fill="url(#lampPool)" />
        <circle cx={cx} cy="546" r="38" fill="url(#lampGlow)" />
        <circle cx={cx} cy="545" r="5" fill="#fef9c3" />
      </g>
    </g>
  );
}

function Car({ color, dir, y, scale, duration, delay }) {
  const flip = dir === 'left' ? -1 : 1;
  return (
    <g
      className={dir === 'right' ? 'move-right' : 'move-left'}
      style={{ animationDuration: `${duration}s`, animationDelay: `${delay}s` }}
    >
      <g transform={`translate(0 ${y}) scale(${flip * scale} ${scale})`}>
        {/* Headlight beam (visible at night) */}
        <polygon points="32,-12 110,-26 110,0" fill="#fef08a" fillOpacity="0.35" className="night-on" />
        {/* Body */}
        <rect x="-32" y="-15" width="64" height="12" rx="4" fill={color} />
        <path d="M-18 -15 L-12 -26 L12 -26 L20 -15 Z" fill={color} />
        {/* Windows */}
        <path d="M-14 -16 L-10 -24 L-1 -24 L-1 -16 Z" fill="#bfdbfe" />
        <path d="M2 -16 L2 -24 L10 -24 L16 -16 Z" fill="#bfdbfe" />
        {/* Wheels */}
        <circle cx="-19" cy="-3" r="5.5" fill="#0f172a" />
        <circle cx="19" cy="-3" r="5.5" fill="#0f172a" />
        <circle cx="-19" cy="-3" r="2" fill="#94a3b8" />
        <circle cx="19" cy="-3" r="2" fill="#94a3b8" />
        {/* Lights */}
        <rect x="29" y="-12" width="4" height="4" rx="1" fill="#fef08a" />
        <rect x="-33" y="-12" width="3" height="4" fill="#ef4444" />
      </g>
    </g>
  );
}

function Person({ color, skin, dir, duration, delay, scale }) {
  return (
    <g
      className={dir === 'right' ? 'move-right' : 'move-left'}
      style={{ animationDuration: `${duration}s`, animationDelay: `${delay}s` }}
    >
      <g transform={`translate(0 ${WALK_Y}) scale(${scale})`}>
        <g className="bob">
          <rect x="-3.5" y="-8" width="3" height="8" rx="1" fill="#1e293b" />
          <rect x="0.5" y="-8" width="3" height="8" rx="1" fill="#1e293b" />
          <rect x="-5" y="-22" width="10" height="15" rx="3" fill={color} />
          <circle cx="0" cy="-27" r="5.5" fill={skin} />
          <path d="M-5.5 -28 a5.5 5.5 0 0 1 11 0 z" fill="#1f2937" />
        </g>
      </g>
    </g>
  );
}

function LoginBackground() {
  return (
    <div className="login-bg" aria-hidden="true">
      <svg
        viewBox="0 0 1200 700"
        preserveAspectRatio="xMidYMax slice"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="nightGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0f172a" />
            <stop offset="60%" stopColor="#312e81" />
            <stop offset="100%" stopColor="#6d28d9" />
          </linearGradient>
          <linearGradient id="sunsetGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7c3aed" />
            <stop offset="55%" stopColor="#f472b6" />
            <stop offset="100%" stopColor="#fb923c" />
          </linearGradient>
          <radialGradient id="lampGlow">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="lampPool">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Sky: sunrise/sunset tint, then night */}
        <rect x="0" y="0" width="1200" height="700" fill="url(#sunsetGradient)" className="sunset-tint" />
        <rect x="0" y="0" width="1200" height="700" fill="url(#nightGradient)" className="night-sky" />

        {/* Stars */}
        <g className="stars">
          {STARS.map((s, i) => (
            <circle
              key={i}
              cx={s.x}
              cy={s.y}
              r={s.r}
              fill="white"
              className="star"
              style={{ animationDuration: `${s.duration}s`, animationDelay: `${s.delay}s` }}
            />
          ))}
        </g>

        {/* Sun: moves left to right in an arc (x and y animate separately) */}
        <g className="sun-x">
          <g className="sun-y">
            <circle cx="600" cy="120" r="70" fill="#fde68a" opacity="0.35" className="sun-glow" />
            <circle cx="600" cy="120" r="44" fill="#fbbf24" />
          </g>
        </g>

        {/* Moon: same arc, in the second half of the cycle */}
        <g className="moon-x">
          <g className="moon-y">
            <circle cx="600" cy="110" r="64" fill="#e0e7ff" opacity="0.18" />
            <circle cx="600" cy="110" r="40" fill="#fef9c3" />
            <circle cx="586" cy="98" r="8" fill="#e5e0a8" />
            <circle cx="614" cy="122" r="6" fill="#e5e0a8" />
            <circle cx="608" cy="94" r="4" fill="#e5e0a8" />
          </g>
        </g>

        {/* Clouds */}
        <g className="clouds-layer">
          {CLOUDS.map((cloud, i) => (
            <Cloud key={i} {...cloud} />
          ))}
        </g>

        {/* Buildings */}
        {BUILDINGS.map((b, i) => (
          <g key={i}>
            <rect x={b.x} y={GROUND_Y - b.h} width={b.w} height={b.h} fill={b.color} />
            <rect x={b.x - 4} y={GROUND_Y - b.h - 8} width={b.w + 8} height="10" fill="#1e1b4b" opacity="0.5" />
            <rect x={b.x + b.w / 2 - 10} y={GROUND_Y - 30} width="20" height="30" rx="3" fill="#1e1b4b" />
          </g>
        ))}

        {/* Ground, sidewalk and road */}
        <rect x="0" y={GROUND_Y} width="1200" height="80" fill="#15803d" />
        <rect x="0" y={GROUND_Y + 4} width="1200" height="16" fill="#cbd5e1" />
        <rect x="0" y="640" width="1200" height="60" fill="#475569" />
        <line
          x1="0" y1="668" x2="1200" y2="668"
          stroke="#e2e8f0" strokeWidth="3" strokeDasharray="30 24" opacity="0.7"
        />

        {/* Trees and lamp posts */}
        {TREES.map((x) => (
          <Tree key={x} x={x} />
        ))}
        {LAMPS.map((x) => (
          <LampPole key={x} x={x} />
        ))}

        {/* Cars and people */}
        {CARS.map((car, i) => (
          <Car key={i} {...car} />
        ))}
        {PEOPLE.map((p, i) => (
          <Person key={i} {...p} />
        ))}

        {/* Darkness at night */}
        <rect x="0" y="0" width="1200" height="700" fill="#0b1030" className="darkness" />

        {/* Things that glow in the dark are drawn last */}
        {BUILDINGS.map((b, i) => (
          <Windows key={i} building={b} index={i} />
        ))}
        {LAMPS.map((x, i) => (
          <LampLight key={x} x={x} index={i} />
        ))}
      </svg>
    </div>
  );
}

export default LoginBackground;