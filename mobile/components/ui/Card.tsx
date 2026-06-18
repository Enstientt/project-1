import { ReactNode } from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Theme } from '@/constants/Theme';

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({ children }: { children: string }) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

export function Pill({
  label,
  variant = 'green',
}: {
  label: string;
  variant?: 'green' | 'amber' | 'red';
}) {
  const colors = {
    green: { bg: Theme.primaryLight, color: Theme.primaryDark },
    amber: { bg: Theme.amberBg, color: Theme.amberText },
    red: { bg: Theme.redBg, color: Theme.redText },
  }[variant];

  return (
    <View style={[styles.pill, { backgroundColor: colors.bg }]}>
      <Text style={[styles.pillText, { color: colors.color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Theme.background,
    borderRadius: Theme.radiusLg,
    borderWidth: 0.5,
    borderColor: Theme.borderLight,
    padding: 14,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '500',
    color: Theme.textSecondary,
    marginTop: 16,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '500',
  },
});
