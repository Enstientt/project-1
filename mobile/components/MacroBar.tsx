import { StyleSheet, Text, View } from 'react-native';
import { Theme } from '@/constants/Theme';

type Props = {
  label: string;
  value: number;
  target: number;
  color: string;
};

export function MacroBar({ label, value, target, color }: Props) {
  const pct = Math.min((value / target) * 100, 100);
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.bar}>
        <View style={[styles.fill, { width: `${pct}%`, backgroundColor: color }]} />
      </View>
      <Text style={styles.val}>{Math.round(value)}g</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  label: { fontSize: 13, color: Theme.textSecondary, width: 60 },
  bar: {
    flex: 1,
    height: 7,
    borderRadius: 4,
    backgroundColor: Theme.backgroundSecondary,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: 4 },
  val: { fontSize: 13, fontWeight: '500', color: Theme.text, width: 60, textAlign: 'right' },
});
