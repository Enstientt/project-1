import Svg, { Circle, Text as SvgText } from 'react-native-svg';
import { Theme } from '@/constants/Theme';

type Props = {
  current: number;
  target: number;
  size?: number;
};

export function CalorieRing({ current, target, size = 100 }: Props) {
  const r = 40;
  const circumference = 2 * Math.PI * r;
  const progress = Math.min(current / target, 1);
  const offset = circumference * (1 - progress);

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Circle cx="50" cy="50" r={r} fill="none" stroke={Theme.primaryLight} strokeWidth={10} />
      <Circle
        cx="50"
        cy="50"
        r={r}
        fill="none"
        stroke={Theme.primary}
        strokeWidth={10}
        strokeDasharray={`${circumference}`}
        strokeDashoffset={offset}
        strokeLinecap="round"
        rotation="-90"
        origin="50, 50"
      />
      <SvgText x="50" y="45" textAnchor="middle" fontSize="17" fontWeight="500" fill={Theme.primary}>
        {current}
      </SvgText>
      <SvgText x="50" y="61" textAnchor="middle" fontSize="11" fill={Theme.textSecondary}>
        / {target}
      </SvgText>
    </Svg>
  );
}
