import Svg, { Defs, LinearGradient, Polyline, Stop, Text as SvgText } from 'react-native-svg';
import { Theme } from '@/constants/Theme';

type Point = { label: string; calories: number };

export function WeeklyChart({ data }: { data: Point[] }) {
  const max = Math.max(...data.map((d) => d.calories), 1);
  const height = 80;
  const width = 300;
  const points = data
    .map((d, i) => {
      const x = 20 + i * 40;
      const y = 60 - (d.calories / max) * 40;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
      <Defs>
        <LinearGradient id="gr" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={Theme.primary} stopOpacity={0.15} />
          <Stop offset="100%" stopColor={Theme.primary} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Polyline
        points={points}
        fill="none"
        stroke={Theme.primary}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {data.map((d, i) => (
        <SvgText
          key={d.label}
          x={20 + i * 40}
          y={76}
          fontSize={10}
          fill={Theme.textSecondary}
          textAnchor="middle">
          {d.label}
        </SvgText>
      ))}
    </Svg>
  );
}
