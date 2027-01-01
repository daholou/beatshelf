import type { ReactNode } from 'react';
import type { SceneId } from '../state/scene.ts';

// Still drawings on a 400 x 400 grid, with the horizon at about 125. Wide screens crop the top and bottom.
const SKY = 'url(#sky)';
const GROUND = 'url(#ground)';
const GLOW = 'url(#glow)';
const HAZE = 'var(--color-haze)';
const HILL = 'var(--color-hill)';
const SHADE = 'var(--color-shade)';
const LAND = 'var(--color-land)';
const DEEP = 'var(--color-deep)';
const LIGHT = 'var(--color-accent)';
const INK = 'var(--color-ink)';

const ART: Record<SceneId, () => ReactNode> = {
  library: Library,
  train: Train,
  fire: Fire,
  shore: Shore,
  field: Field,
  palms: Palms,
  brook: Brook,
};

/** The still picture behind the sounds, in the colors of the theme. */
export function SceneArt({ scene }: { scene: SceneId }) {
  const Art = ART[scene];
  return (
    <svg
      key={scene} // a new element, so that it fades in
      viewBox="0 0 400 400"
      preserveAspectRatio="xMidYMid slice"
      className="scene-fade absolute inset-0 size-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="var(--color-sky)" />
          <stop offset="1" stopColor={HAZE} />
        </linearGradient>
        <linearGradient id="ground" x2="0" y2="1">
          <stop stopColor={SHADE} />
          <stop offset="1" stopColor={LAND} />
        </linearGradient>
        <radialGradient id="glow">
          <stop stopColor={LIGHT} stopOpacity="0.55" />
          <stop offset="1" stopColor={LIGHT} stopOpacity="0" />
        </radialGradient>
      </defs>
      <Art />
    </svg>
  );
}

function Line({ d, color, width, opacity }: { d: string; color: string; width: number; opacity?: number }) {
  return <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" opacity={opacity} />;
}

function Moon({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g fill={LIGHT}>
      <circle cx={x} cy={y} r={r * 2.1} opacity="0.12" />
      <circle cx={x} cy={y} r={r} />
    </g>
  );
}

function Stars() {
  const stars = [[40, 52], [92, 38], [140, 70], [205, 44], [250, 78], [352, 50], [376, 92], [20, 96]];
  return (
    <g fill={INK} opacity="0.8">
      {stars.map(([x, y], i) => (
        <circle key={x} cx={x} cy={y} r={i % 3 ? 1.1 : 1.7} />
      ))}
    </g>
  );
}

function Lamp({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cy="6" rx="60" ry="50" fill={GLOW} />
      <path d="M-17 0l7-22h20l7 22Z" fill={LIGHT} />
      <path d="M-2 0h4v26h8v5h-20v-5h8Z" fill={INK} />
    </g>
  );
}

function Shelves({ x }: { x: number }) {
  const books: ReactNode[] = [];
  for (let row = 0; row < 4; row++) {
    const bottom = 60 + row * 56;
    let left = x + 5;
    for (let i = 0; left < x + 82; i++) {
      const width = Math.min(6 + ((i * 5 + row * 3) % 6), x + 87 - left);
      const height = 32 + ((i * 7 + row * 5) % 13);
      const color = (i + row) % 7 === 3 ? LIGHT : (i + row) % 3 ? HILL : HAZE;
      books.push(<rect key={`${row}/${i}`} x={left} y={bottom - height} width={width} height={height} fill={color} />);
      left += width + 1.5;
    }
    books.push(<rect key={row} x={x} y={bottom} width="92" height="5" fill={SHADE} />);
  }
  return (
    <>
      <rect x={x} y="8" width="92" height="226" fill={DEEP} />
      {books}
    </>
  );
}

function Library() {
  const rain = [[126, 34], [150, 60], [172, 30], [196, 78], [214, 40], [236, 66], [262, 32], [276, 84], [134, 98], [162, 112], [226, 108], [252, 118], [182, 128]];
  return (
    <>
      <rect width="400" height="400" fill={SHADE} />
      <rect x="112" y="22" width="176" height="186" fill={SKY} />
      <path d="M112 158h22v-16l16-12 16 12v10h22v-28h26v28h18v-14l18-12 18 12v70H112Z" fill={SHADE} />
      <path d="M142 150h7v9h-7ZM205 136h7v9h-7ZM205 152h7v9h-7ZM248 150h7v9h-7Z" fill={LIGHT} />
      <Line d={rain.map(([x, y]) => `M${x} ${y}l-6 20`).join('')} color={INK} width={1.8} opacity={0.6} />
      <path d="M197 22h6v186h-6ZM112 92h176v5H112Z" fill={DEEP} />
      <rect x="108" y="18" width="184" height="192" fill="none" stroke={DEEP} strokeWidth="9" />
      <rect x="96" y="206" width="208" height="13" rx="3" fill={DEEP} />
      <Shelves x={0} />
      <Shelves x={308} />
      <rect y="234" width="400" height="166" fill={GROUND} />
      <rect y="234" width="400" height="4" fill={DEEP} />
      <path d="M126 238h148l66 162H60Z" fill={HILL} opacity="0.55" />
      <Lamp x={267} y={176} />
    </>
  );
}

function Train() {
  return (
    <>
      <rect width="400" height="400" fill={SHADE} />
      <svg x="34" y="26" width="332" height="176" viewBox="0 0 332 176">
        <rect width="332" height="176" fill={SKY} />
        <Moon x={236} y={46} r={18} />
        <path d="M0 104q60-40 120-14t110-16 102 18v84H0Z" fill={HILL} />
        <path d="M0 132q80-28 170-6t162-10v60H0Z" fill={SHADE} />
        <path d="M96 116h4v5h-4ZM108 119h4v5h-4ZM262 124h4v5h-4Z" fill={LIGHT} />
        <Line d="M0 54q64 26 128 0t128 0 128 0M0 64q64 26 128 0t128 0 128 0" color={DEEP} width={1.6} />
        <path d="M125.5 40h5v136h-5ZM112 52h32v4h-32ZM253.5 40h5v136h-5ZM240 52h32v4h-32Z" fill={DEEP} />
        <rect y="164" width="332" height="12" fill={LAND} />
      </svg>
      <rect x="30" y="22" width="340" height="184" rx="20" fill="none" stroke={DEEP} strokeWidth="10" />
      <path d="M30 20h34q6 70-22 150l-12 4ZM370 20h-34q-6 70 22 150l12 4Z" fill={LIGHT} opacity="0.32" />
      <rect y="8" width="400" height="7" fill={DEEP} />
      <rect y="222" width="400" height="178" fill={GROUND} />
      {/* The table, with a lamp and a cup. */}
      <path d="M128 222h144l14 40H114Z" fill={DEEP} />
      <rect x="114" y="260" width="172" height="6" rx="3" fill={HILL} />
      <Lamp x={160} y={204} />
      <path d="M226 218h22v10a8 8 0 0 1-8 8h-6a8 8 0 0 1-8-8Z" fill={INK} />
      <Line d="M248 221q9 1 0 9" color={INK} width={2.5} />
      {/* The seats on both sides. */}
      <path d="M0 180q58-6 66 30l14 190H0ZM400 180q-58-6-66 30l-14 190h80Z" fill={DEEP} />
      <path d="M0 192q44-2 50 24l6 60H0ZM400 192q-44-2-50 24l-6 60h56Z" fill={HILL} />
    </>
  );
}

/** A tree from the middle of its base, drawn on a grid 100 high. */
const PINE =
  'M0-100Q7-76 20-64 15-62 11-64 17-44 31-31 24-28 19-31 23-15 34 0H-34Q-23-15-19-31-24-28-31-31-17-44-11-64-15-62-20-64-7-76 0-100Z';

function Pine({ x, y, height, color }: { x: number; y: number; height: number; color: string }) {
  return <path d={PINE} transform={`translate(${x} ${y}) scale(${height / 100})`} fill={color} />;
}

/** A fallen log to sit on: rough bark, a broken branch, and its sawn end turned to the viewer. */
function Log({ transform }: { transform: string }) {
  return (
    <g transform={transform}>
      <ellipse cx="56" cy="37" rx="66" ry="7" fill={DEEP} opacity="0.6" />
      <path d="M58 4l9-17 9 3-5 17Z" fill={DEEP} />
      <path d="M-10 1q18-5 38-1t38-1 40 2v34q-22 4-42 1t-38 2-36-2Z" fill={DEEP} />
      <path d="M-10 1q18-5 38-1t38-1 40 2v5q-24-3-42 0t-38 0-36 1Z" fill={HAZE} opacity="0.75" />
      <Line d="M-4 14q20-4 38 0M46 13q18 4 36-1M4 24q22 4 44-1M60 25q14-3 28 0" color={HILL} width={2.5} />
      <ellipse cx="106" cy="18" rx="10" ry="17.5" fill={HAZE} />
      <g fill="none" stroke={SHADE} strokeWidth="1.6">
        <ellipse cx="106" cy="18" rx="6.5" ry="11.5" />
        <ellipse cx="106" cy="18" rx="3" ry="5.5" />
        <path d="M106 18l7-9" />
      </g>
    </g>
  );
}

function Fire() {
  return (
    <>
      <rect width="400" height="170" fill="var(--color-sky)" />
      <Stars />
      {[20, 58, 98, 140, 186, 226, 264, 308, 346, 386].map((x, i) => (
        <Pine key={x} x={x} y={168} height={78 + ((i * 29) % 34)} color={HILL} />
      ))}
      {[-2, 36, 80, 326, 366, 402].map((x, i) => (
        <Pine key={x} x={x} y={178} height={114 + ((i * 31) % 36)} color={SHADE} />
      ))}
      <path d="M0 162q100-10 200-2t200-4v244H0Z" fill={GROUND} />
      <ellipse cx="200" cy="200" rx="190" ry="96" fill={GLOW} />
      <path d="M200 112c8 26 40 40 40 70a40 32 0 0 1-80 0c0-14 8-24 16-34 2 10 6 14 10 16 6-18 2-34 14-52Z" fill={LIGHT} />
      <path d="M203 152c4 14 18 22 18 36a20 17 0 0 1-40 0c0-8 5-14 9-19 1 6 3 8 5 9 3-9 2-17 8-26Z" fill={INK} opacity="0.85" />
      <Line d="M156 214l86-16M158 198l88 16" color={DEEP} width={13} />
      <Line d="M158 210l80-15" color={HILL} width={2} />
      <Log transform="translate(-6 206) rotate(14)" />
      <Log transform="translate(406 212) scale(-1 1) rotate(11)" />
      <path d="M0 356q110-26 210-6t190-8v58H0Z" fill={LAND} />
    </>
  );
}

function Shore() {
  const glints = [[238, 134, 68], [250, 146, 46], [232, 158, 72], [254, 171, 40], [240, 186, 58], [256, 203, 30]];
  return (
    <>
      <rect width="400" height="150" fill={SKY} />
      <Stars />
      <Moon x={272} y={96} r={24} />
      <rect y="124" width="400" height="170" fill={HILL} />
      <rect y="124" width="400" height="3" fill={HAZE} />
      {glints.map(([x, y, width], i) => (
        <rect key={y} x={x} y={y} width={width} height="4" rx="2" fill={LIGHT} opacity={0.85 - i * 0.11} />
      ))}
      <path d="M0 92q34-10 62 8t62 26H0Z" fill={SHADE} />
      <path d="M40 108l3-46h12l3 46ZM39 52q10-12 20 0Z" fill={DEEP} />
      <rect x="41" y="52" width="16" height="10" rx="2" fill={LIGHT} />
      <Line
        d="M20 156q26-8 52 0t52 0M330 168q20-7 40 0M96 186q26-8 52 0M10 214q34-9 68 0t68 0M300 222q30-9 60 0"
        color={HAZE}
        width={2.5}
        opacity={0.7}
      />
      <path d="M0 262q70-26 150-6t150-8 100 4v148H0Z" fill={HAZE} opacity="0.75" />
      <path d="M0 270q70-26 150-6t150-8 100 4v140H0Z" fill={GROUND} />
      <path d="M400 330q-80-8-120 20t-120 50h240Z" fill={LAND} />
      <g fill={HILL}>
        <circle cx="58" cy="350" r="5" />
        <circle cx="76" cy="362" r="3" />
        <circle cx="322" cy="302" r="4" />
      </g>
    </>
  );
}

function Field() {
  const grass = [8, 22, 34, 50, 66, 84, 104, 300, 318, 336, 350, 366, 380, 394];
  const blades = grass.map((x, i) => {
    const height = 46 + ((i * 37) % 50);
    const lean = (i % 2 ? 1 : -1) * (8 + (i % 5) * 3);
    return `M${x} 404q${lean / 5} ${-0.6 * height} ${lean} ${-height}`;
  });
  return (
    <>
      <rect width="400" height="150" fill={SKY} />
      <Stars />
      <Moon x={300} y={72} r={21} />
      <path d="M0 128q60-34 130-14t130-6 140-6v60H0Z" fill={HILL} />
      <path d="M0 146q90-26 190-6t210-12v60H0Z" fill={SHADE} />
      <path d="M62 150q4-26 0-44h8q-3 24 2 44Z" fill={DEEP} />
      <path d="M66 60c22-4 38 12 34 28 12 12 0 30-16 26-10 10-28 8-32-1-18 4-28-14-18-26-4-16 12-30 32-27Z" fill={DEEP} />
      <path d="M0 158q120-24 230-8t170-6v256H0Z" fill={GROUND} />
      <Line d="M212 152q-10 60-90 120T40 400" color={HILL} width={9} opacity={0.7} />
      <path d="M0 330q90-34 170-8t230-14v92H0Z" fill={LAND} />
      <Line d={blades.join('')} color={DEEP} width={3} />
    </>
  );
}

/** A palm leaf from the crown outwards: a rib that bends down, with leaflets hanging from it. */
function frond(reach: number, rise: number, drop: number): string {
  const at = (t: number) => [2 * t * (1 - t) * reach * 0.55 + t * t * reach, -2 * t * (1 - t) * rise + t * t * drop];
  const [endX, endY] = at(1);
  let path = `M0 0Q${(reach * 0.55).toFixed(1)} ${-rise} ${endX} ${endY}`;
  for (let i = 2; i < 16; i++) {
    const [x, y] = at(i / 16);
    const length = 21 * Math.sin((Math.PI * (i + 1)) / 18) ** 0.7;
    const out = Math.sign(reach) * length * 0.45;
    path += `M${x.toFixed(1)} ${y.toFixed(1)}q${(out * 0.7).toFixed(1)} ${(length * 0.3).toFixed(1)} ${out.toFixed(1)} ${length.toFixed(1)}`;
  }
  return path;
}

const CROWN = [
  frond(74, 26, 30),
  frond(-74, 26, 30),
  frond(60, 58, -8),
  frond(-60, 58, -8),
  frond(46, 12, 58),
  frond(-46, 12, 58),
  frond(42, 52, -30),
].join('');

/** A palm tree from the middle of its base. `lean` is how far its crown stands to the side. */
function Palm({ x, y, height, lean, size, color }: { x: number; y: number; height: number; lean: number; size: number; color: string }) {
  const bend = `${lean * 0.1} ${-height * 0.6} ${lean} ${-height}`;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M${-6 * size} 0Q${bend}h${4 * size}Q${lean * 0.1 + 6 * size} ${-height * 0.6} ${7 * size} 0Z`} fill={color} />
      <g transform={`translate(${lean + 2 * size} ${-height}) scale(${size})`}>
        <Line d={CROWN} color={color} width={3.2} />
        <path d="M-7 3a5 5 0 0 1 7-4 5 5 0 0 1 7 4 5 5 0 0 1-7 5 5 5 0 0 1-7-5Z" fill={color} />
      </g>
    </g>
  );
}

function Palms() {
  return (
    <>
      <rect width="400" height="170" fill={SKY} />
      <Stars />
      <Moon x={206} y={84} r={23} />
      <path d="M0 138q70-26 150-8t130-4 120-6v60H0Z" fill={HILL} />
      <Palm x={132} y={152} height={56} lean={-8} size={0.36} color={SHADE} />
      <Palm x={158} y={152} height={42} lean={7} size={0.3} color={SHADE} />
      <Palm x={262} y={152} height={50} lean={9} size={0.34} color={SHADE} />
      <path d="M0 148q110-14 220-4t180-6v262H0Z" fill={GROUND} />
      <path d="M186 146q26 50-20 104T120 400h150q-20-90 6-146T206 146Z" fill={HILL} opacity="0.45" />
      <Palm x={42} y={262} height={178} lean={34} size={1} color={DEEP} />
      <Palm x={352} y={236} height={150} lean={-26} size={0.84} color={DEEP} />
      <ellipse cx="36" cy="265" rx="78" ry="9" fill={DEEP} />
      <ellipse cx="360" cy="239" rx="66" ry="8" fill={DEEP} />
      <path d="M0 350q100-30 200-8t200-12v70H0Z" fill={LAND} />
    </>
  );
}

/** A stone in the water, lit from above, with a ripple where the water parts. */
function Stone({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <Line d="M-27 7q27 13 54 0" color={HAZE} width={2.5} />
      <path d="M-20 6q-3-15 11-19 15-5 24 6 7 7 5 13-20 7-40 0Z" fill={DEEP} />
      <path d="M-15-4q4-8 13-9 9-1 14 4-14-2-27 5Z" fill={HAZE} opacity="0.8" />
    </g>
  );
}

function Brook() {
  const glints = [[207, 158, 9], [194, 178, 14], [212, 203, 20], [234, 232, 24], [200, 262, 32], [150, 296, 30], [214, 318, 42], [132, 352, 48]];
  return (
    <>
      <rect width="400" height="170" fill={SKY} />
      <Stars />
      <Moon x={206} y={78} r={22} />
      {[14, 52, 90, 126, 158, 250, 284, 322, 360, 394].map((x, i) => (
        <Pine key={x} x={x} y={152} height={56 + ((i * 29) % 30)} color={HILL} />
      ))}
      {[-4, 34, 78, 122, 292, 334, 374, 404].map((x, i) => (
        <Pine key={x} x={x} y={164} height={92 + ((i * 31) % 34)} color={SHADE} />
      ))}
      <path d="M0 150q100-10 200-2t200-4v256H0Z" fill={GROUND} />
      {/* The water comes from between the trees and widens towards the viewer. */}
      <path d="M200 148c-14 20-20 30 2 52s18 40-28 66S62 330 44 400h248c-4-50-34-70-16-104s10-62-26-88-32-40-34-60Z" fill={HILL} />
      {glints.map(([x, y, width], i) => (
        <rect key={y} x={x} y={y} width={width} height={i < 3 ? 2 : 3.5} rx="1.7" fill={LIGHT} opacity={0.8 - i * 0.07} />
      ))}
      <Stone x={226} y={216} size={0.5} />
      <Stone x={188} y={284} size={0.8} />
      <Stone x={256} y={288} size={0.7} />
      <Stone x={118} y={334} size={1.1} />
      <Stone x={238} y={352} size={1.25} />
      <Pine x={30} y={262} height={212} color={DEEP} />
      <Pine x={372} y={248} height={188} color={DEEP} />
      <path d="M0 262q40-8 86 6-60 30-86 78ZM400 246q-44-4-78 10 40 30 78 70Z" fill={DEEP} />
    </>
  );
}
