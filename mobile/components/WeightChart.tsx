import Svg, { Polyline, Text as SvgText } from 'react-native-svg';
import { Theme } from '@/constants/Theme';

type Point = { date: string; weight: number };

export function WeightChart({ data }: { data: Point[] }) {
  if (data.length < 2) return null;

  const min = Math.min(...data.map((d) => d.weight)) - 1;
  const max = Math.max(...data.map((d) => d.weight)) + 1;
  const range = max - min || 1;
  const height = 80;
  const width = 300;

  const points = data
    .map((d, i) => {
      const x = 20 + (i / (data.length - 1)) * 240;
      const y = 60 - ((d.weight - min) / range) * 40;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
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
          key={d.date}
          x={20 + (i / (data.length - 1)) * 240}
          y={76}
          fontSize={9}
          fill={Theme.textSecondary}
          textAnchor="middle">
          {new Date(d.date).toLocaleDateString('en', { weekday: 'short' }).slice(0, 3)}
        </SvgText>
      ))}
    </Svg>
  );
}
