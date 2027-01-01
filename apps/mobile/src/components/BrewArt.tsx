import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import { colors } from '@/theme';

/**
 * Illustrations of the brewing methods, one per drink type id in src/brew.ts.
 * Flat shapes in the app's coffee palette on a soft circle, drawn in a 120 × 120
 * box so they line up in a grid.
 */
const INK = colors.primary; // outlines
const COFFEE = '#6B3A22';
const CREMA = '#C8915A';
const STEEL = '#E7E1DA';
const STEEL_DARK = '#B9AEA3';
const GLASS = '#F4F8F7';
const WATER = colors.attribute;
const COPPER = '#C98B4F';
const FLAME = '#D98A2B';
const WHITE = '#FFFFFF';

const line = {
  stroke: INK,
  strokeWidth: 3,
  strokeLinejoin: 'round' as const,
  strokeLinecap: 'round' as const,
};
const thin = { ...line, strokeWidth: 2 };

function Steam({ x, y, n = 2 }: { x: number; y: number; n?: number }) {
  return (
    <G opacity={0.55}>
      {Array.from({ length: n }, (_, i) => (
        <Path key={i} d={`M${x + i * 12} ${y} q-5 -6 0 -12 q5 -6 0 -12`} fill="none" {...thin} />
      ))}
    </G>
  );
}

const ART: Record<string, ReactNode> = {
  espresso: (
    <G>
      <Ellipse cx={60} cy={95} rx={34} ry={7} fill={WHITE} {...line} />
      <Path d="M82 66 Q96 66 94 77 Q92 87 80 85" fill="none" {...line} />
      <Path d="M36 62 L84 62 L80 86 Q79 93 71 93 L49 93 Q41 93 40 86 Z" fill={WHITE} {...line} />
      <Ellipse cx={60} cy={62} rx={24} ry={5} fill={CREMA} {...line} />
      <Path d="M48 63 Q56 60 66 64" fill="none" stroke={COFFEE} strokeWidth={2} opacity={0.5} />
      <Steam x={52} y={50} />
    </G>
  ),
  'pour-over': (
    <G>
      <Line
        x1={60}
        y1={14}
        x2={60}
        y2={38}
        stroke={WATER}
        strokeWidth={3.5}
        strokeLinecap="round"
      />
      <Path
        d="M40 76 L80 76 L84 100 Q84 106 78 106 L42 106 Q36 106 36 100 Z"
        fill={GLASS}
        {...line}
      />
      <Path d="M38 91 L82 91 L83 100 Q83 104 78 104 L42 104 Q37 104 37 100 Z" fill={COFFEE} />
      <Rect x={44} y={70} width={32} height={7} rx={3} fill={STEEL_DARK} {...line} />
      <Path d="M32 44 L88 44 L72 72 L48 72 Z" fill={WHITE} {...line} />
      <Rect x={28} y={38} width={64} height={8} rx={4} fill={WHITE} {...line} />
      <Path d="M36 46 L84 46 L80 52 L40 52 Z" fill={COFFEE} opacity={0.85} />
      <Line x1={50} y1={55} x2={55} y2={68} {...thin} opacity={0.35} />
      <Line x1={60} y1={55} x2={60} y2={68} {...thin} opacity={0.35} />
      <Line x1={70} y1={55} x2={65} y2={68} {...thin} opacity={0.35} />
      <Circle cx={60} cy={84} r={2.5} fill={COFFEE} />
    </G>
  ),
  'french-press': (
    <G>
      <Path d="M76 50 Q92 50 92 64 L92 76 Q92 90 76 90" fill="none" {...line} strokeWidth={5} />
      <Rect x={36} y={42} width={40} height={58} rx={4} fill={GLASS} {...line} />
      <Rect x={39} y={62} width={34} height={36} rx={2} fill={COFFEE} />
      <Rect x={39} y={56} width={34} height={7} fill={CREMA} />
      <Line x1={39} y1={58} x2={73} y2={58} stroke={STEEL_DARK} strokeWidth={3} />
      <Line
        x1={56}
        y1={18}
        x2={56}
        y2={57}
        stroke={STEEL_DARK}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <Rect x={33} y={36} width={46} height={9} rx={3} fill={STEEL} {...line} />
      <Path d="M36 40 L28 36" {...line} />
      <Circle cx={56} cy={16} r={6} fill={INK} />
      <Rect x={33} y={98} width={46} height={7} rx={3} fill={STEEL} {...line} />
    </G>
  ),
  aeropress: (
    <G>
      <Path d="M80 90 Q92 90 92 98 Q92 106 80 105" fill="none" {...line} />
      <Path
        d="M36 86 L84 86 L81 106 Q80 110 75 110 L45 110 Q40 110 39 106 Z"
        fill={WHITE}
        {...line}
      />
      <Rect x={44} y={48} width={32} height={38} rx={3} fill={GLASS} {...line} />
      <Rect x={46} y={66} width={28} height={18} fill={COFFEE} />
      <Rect x={40} y={82} width={40} height={6} rx={2} fill={INK} />
      <Rect x={48} y={22} width={24} height={30} rx={3} fill={STEEL_DARK} {...line} />
      <Rect x={46} y={49} width={28} height={6} rx={2} fill={INK} />
      <Rect x={43} y={16} width={34} height={8} rx={3} fill={STEEL} {...line} />
      <G opacity={0.4}>
        {[60, 66, 72].map((y) => (
          <Line key={y} x1={48} y1={y} x2={54} y2={y} stroke={INK} strokeWidth={1.5} />
        ))}
      </G>
    </G>
  ),
  'moka-pot': (
    <G>
      <Path d="M82 42 L97 46 L95 68 L80 63" fill={INK} {...line} />
      <Path d="M40 104 L80 104 L74 72 L46 72 Z" fill={STEEL} {...line} />
      <Rect x={45} y={66} width={30} height={8} fill={STEEL_DARK} {...line} />
      <Path d="M46 66 L74 66 L82 38 L38 38 Z" fill={STEEL} {...line} />
      <Path d="M38 38 L28 41 L38 46" fill={STEEL} {...line} />
      <Path d="M38 38 Q60 26 82 38 Z" fill={STEEL} {...line} />
      <Circle cx={60} cy={27} r={4.5} fill={INK} />
      <G opacity={0.3}>
        <Line x1={53} y1={41} x2={55} y2={64} stroke={INK} strokeWidth={2} />
        <Line x1={67} y1={41} x2={65} y2={64} stroke={INK} strokeWidth={2} />
        <Line x1={53} y1={75} x2={51} y2={101} stroke={INK} strokeWidth={2} />
        <Line x1={67} y1={75} x2={69} y2={101} stroke={INK} strokeWidth={2} />
      </G>
      <Circle cx={72} cy={88} r={3} fill={STEEL_DARK} stroke={INK} strokeWidth={1.5} />
      <Steam x={22} y={34} n={1} />
    </G>
  ),
  'south-indian-filter': (
    <G>
      <Rect x={22} y={60} width={38} height={44} rx={4} fill={STEEL} {...line} />
      <Rect x={24} y={38} width={34} height={28} rx={3} fill={STEEL} {...line} />
      <G fill={STEEL_DARK}>
        {[30, 37, 44, 51].map((x) => (
          <Circle key={x} cx={x} cy={60} r={1.6} />
        ))}
      </G>
      <Rect x={21} y={31} width={40} height={8} rx={3} fill={STEEL_DARK} {...line} />
      <Circle cx={41} cy={26} r={4.5} fill={INK} />
      <Path d="M64 92 Q64 106 80 106 L88 106 Q104 106 104 92 Z" fill={STEEL} {...line} />
      <Path d="M71 60 L97 60 L93 96 L75 96 Z" fill={STEEL} {...line} />
      <Ellipse cx={84} cy={60} rx={13} ry={3.5} fill="#E9D3B6" {...line} />
      <Steam x={79} y={50} />
    </G>
  ),
  'cold-brew': (
    <G>
      <Path d="M30 24 A10 10 0 1 0 40 36 A8 8 0 1 1 30 24 Z" fill={CREMA} opacity={0.9} />
      <Rect x={36} y={40} width={48} height={66} rx={10} fill={GLASS} {...line} />
      <Rect x={39} y={58} width={42} height={45} rx={8} fill={COFFEE} />
      <Rect
        x={44}
        y={60}
        width={14}
        height={14}
        rx={3}
        fill="#EAF2F1"
        opacity={0.85}
        transform="rotate(-12 51 67)"
      />
      <Rect
        x={62}
        y={72}
        width={13}
        height={13}
        rx={3}
        fill="#EAF2F1"
        opacity={0.75}
        transform="rotate(10 68 78)"
      />
      <Line
        x1={72}
        y1={14}
        x2={65}
        y2={62}
        stroke={WATER}
        strokeWidth={4.5}
        strokeLinecap="round"
      />
      <Rect x={34} y={30} width={52} height={12} rx={3} fill={STEEL_DARK} {...line} />
      <Line x1={40} y1={36} x2={80} y2={36} stroke={INK} strokeWidth={1.5} opacity={0.4} />
    </G>
  ),
  'batch-brew': (
    <G>
      <Rect x={72} y={24} width={20} height={76} rx={4} fill={INK} />
      <Rect x={28} y={22} width={64} height={17} rx={5} fill={INK} />
      <Rect x={42} y={39} width={26} height={4} rx={1} fill={STEEL_DARK} />
      <Circle cx={55} cy={49} r={2.5} fill={COFFEE} />
      <Path d="M38 66 Q24 68 26 80 Q28 90 36 89" fill="none" {...line} />
      <Path d="M38 60 L68 60 L72 96 L34 96 Z" fill={GLASS} {...line} />
      <Path d="M36 78 L70 78 L72 96 L34 96 Z" fill={COFFEE} />
      <Rect x={40} y={55} width={26} height={7} rx={2} fill={INK} />
      <Rect x={26} y={96} width={68} height={10} rx={3} fill={INK} />
      <Circle cx={82} cy={88} r={3} fill={FLAME} />
    </G>
  ),
  turkish: (
    <G>
      <Line x1={74} y1={62} x2={104} y2={44} stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <Path
        d="M34 100 Q28 100 29 93 L38 66 Q39 60 35 56 L73 56 Q69 60 70 66 L79 93 Q80 100 74 100 Z"
        fill={COPPER}
        {...line}
      />
      <Ellipse cx={54} cy={56} rx={19} ry={4} fill={CREMA} {...line} />
      <Line x1={40} y1={74} x2={68} y2={74} stroke={INK} strokeWidth={2} opacity={0.3} />
      <G fill={FLAME}>
        <Path d="M44 112 Q40 106 46 102 Q46 107 50 108 Q50 112 44 112 Z" />
        <Path d="M56 112 Q52 105 58 100 Q58 106 62 107 Q62 112 56 112 Z" />
        <Path d="M68 112 Q64 106 70 102 Q70 107 74 108 Q74 112 68 112 Z" />
      </G>
    </G>
  ),
  siphon: (
    <G>
      <Line x1={90} y1={22} x2={90} y2={104} stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <Line x1={78} y1={68} x2={90} y2={68} {...line} />
      <Path d="M42 18 L78 18 L73 50 Q60 60 47 50 Z" fill={GLASS} {...line} />
      <Path d="M45 32 L75 32 L73 50 Q60 60 47 50 Z" fill={COFFEE} />
      <Rect x={56} y={54} width={8} height={16} fill={GLASS} {...line} />
      <Circle cx={60} cy={82} r={19} fill={GLASS} {...line} />
      <Path d="M43 88 A19 19 0 0 0 77 88 Z" fill={WATER} opacity={0.35} />
      <Rect x={48} y={104} width={24} height={7} rx={2} fill={INK} />
      <Path d="M60 104 Q54 98 60 92 Q66 98 60 104 Z" fill={FLAME} />
      <Rect x={74} y={104} width={28} height={7} rx={2} fill={INK} />
    </G>
  ),
};

/** The illustration for a brewing method, or a plain cup for one without its own. */
export function BrewArt({ method, size = 96 }: { method: string; size?: number }) {
  return (
    // Decorative: the method's name is always written next to it.
    <View aria-hidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox="0 0 120 120">
        <Circle cx={60} cy={62} r={52} fill={colors.chip} />
        {ART[method] ?? ART.espresso}
      </Svg>
    </View>
  );
}
