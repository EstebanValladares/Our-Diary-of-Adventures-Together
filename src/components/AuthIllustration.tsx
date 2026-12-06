import React from 'react';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';

const FLAG_COLORS = ['#F7A8B8', '#FFD98E', '#9ED8C0', '#A9C4FF', '#C9B5F5'];

function House({
  x,
  y,
  w,
  h,
  wall,
  roof,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  wall: string;
  roof: string;
}) {
  return (
    <G>
      <Rect x={x} y={y} width={w} height={h} fill={wall} />
      <Path d={`M ${x - 4} ${y} L ${x + w / 2} ${y - h * 0.45} L ${x + w + 4} ${y} Z`} fill={roof} />
      <Rect x={x + w * 0.4} y={y + h * 0.4} width={w * 0.22} height={h * 0.6} rx={2} fill="#8E7CC3" opacity={0.55} />
      <Rect x={x + w * 0.12} y={y + h * 0.2} width={w * 0.18} height={h * 0.2} rx={2} fill="#FFFFFF" opacity={0.7} />
    </G>
  );
}

/** Ilustración pastel de un Pueblo Mágico (montañas, iglesia, casas y papel picado). */
export function AuthIllustration() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice">
      <Defs>
        <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#BFD3FF" />
          <Stop offset="0.6" stopColor="#E3DCFA" />
          <Stop offset="1" stopColor="#FCE3E8" />
        </LinearGradient>
      </Defs>

      <Rect x={0} y={0} width={400} height={300} fill="url(#sky)" />

      {/* Sol y nubes */}
      <Circle cx={300} cy={92} r={34} fill="#FFE2B8" opacity={0.95} />
      <Circle cx={300} cy={92} r={50} fill="#FFE2B8" opacity={0.3} />
      <Ellipse cx={92} cy={86} rx={42} ry={11} fill="#FFFFFF" opacity={0.85} />
      <Ellipse cx={120} cy={77} rx={26} ry={10} fill="#FFFFFF" opacity={0.85} />
      <Ellipse cx={330} cy={140} rx={32} ry={8} fill="#FFFFFF" opacity={0.7} />

      {/* Montañas lejanas */}
      <Path d="M 0 210 L 70 130 L 125 190 L 190 112 L 262 200 L 330 140 L 400 205 L 400 300 L 0 300 Z" fill="#C5C2F2" />
      <Path d="M 190 112 L 168 140 L 190 132 L 208 144 Z" fill="#FFFFFF" opacity={0.7} />
      <Path d="M 70 130 L 56 150 L 72 144 L 86 154 Z" fill="#FFFFFF" opacity={0.6} />

      {/* Colinas medias */}
      <Path d="M 0 232 Q 90 188 190 222 T 400 214 L 400 300 L 0 300 Z" fill="#A9BDF2" />

      {/* Papel picado */}
      <Path d="M 0 40 Q 100 78 200 46 T 400 52" stroke="#FFFFFF" strokeWidth={1.5} fill="none" opacity={0.9} />
      {FLAG_COLORS.concat(FLAG_COLORS, FLAG_COLORS).map((color, i) => {
        const x = 18 + i * 26;
        const t = x / 400;
        const y = 40 + Math.sin(t * Math.PI * 2 - 0.4) * 9 + t * 8 + 6;
        return (
          <Path
            key={`flag-${i}`}
            d={`M ${x} ${y} L ${x + 16} ${y} L ${x + 16} ${y + 15} L ${x + 8} ${y + 10} L ${x} ${y + 15} Z`}
            fill={color}
            opacity={0.95}
          />
        );
      })}

      {/* Pueblo: iglesia */}
      <G>
        <Rect x={178} y={206} width={44} height={50} fill="#FFF4E6" />
        <Rect x={186} y={176} width={28} height={32} fill="#FFF4E6" />
        <Path d="M 183 177 L 200 154 L 217 177 Z" fill="#F4A58A" />
        <Rect x={198.5} y={140} width={3} height={16} fill="#8E7CC3" />
        <Rect x={193} y={146} width={14} height={3} fill="#8E7CC3" />
        <Path d="M 190 256 L 190 232 Q 200 220 210 232 L 210 256 Z" fill="#8E7CC3" opacity={0.6} />
        <Circle cx={200} cy={190} r={5} fill="#FFD98E" />
      </G>

      {/* Pueblo: casitas */}
      <House x={96} y={222} w={40} h={34} wall="#FBD3DC" roof="#E98F7B" />
      <House x={138} y={232} w={34} h={26} wall="#FFE9B8" roof="#D9806B" />
      <House x={228} y={228} w={38} h={30} wall="#CFE8DD" roof="#E98F7B" />
      <House x={270} y={218} w={44} h={38} wall="#D9D2FA" roof="#D9806B" />
      <House x={44} y={236} w={36} h={26} wall="#FFE9B8" roof="#E98F7B" />
      <House x={322} y={234} w={36} h={28} wall="#FBD3DC" roof="#D9806B" />

      {/* Primer plano */}
      <Path d="M 0 262 Q 120 236 230 258 T 400 250 L 400 300 L 0 300 Z" fill="#8FA6EA" />

      {/* Nopales */}
      <G fill="#7FC8A9">
        <Rect x={26} y={246} width={9} height={30} rx={4.5} />
        <Rect x={14} y={254} width={8} height={14} rx={4} />
        <Rect x={39} y={252} width={8} height={12} rx={4} />
        <Rect x={362} y={250} width={9} height={28} rx={4.5} />
        <Rect x={351} y={258} width={8} height={13} rx={4} />
        <Rect x={375} y={256} width={8} height={11} rx={4} />
      </G>
    </Svg>
  );
}
