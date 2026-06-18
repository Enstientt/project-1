import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Theme } from '@/constants/Theme';
import { Pill } from '@/components/ui/Card';
import type { Meal } from '@/lib/api';

export function MealRow({ meal, onDelete }: { meal: Meal; onDelete?: (id: string) => void }) {
  const pillVariant =
    meal.calories > 400 ? 'amber' : meal.type === 'Snack' && meal.calories > 350 ? 'amber' : 'green';

  return (
    <Pressable
      style={styles.row}
      onLongPress={() => {
        if (!onDelete) return;
        Alert.alert('Remove meal?', meal.name, [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Remove', style: 'destructive', onPress: () => onDelete(meal.id) },
        ]);
      }}>
      <View style={styles.left}>
        <View style={[styles.avatar, { backgroundColor: meal.bgColor }]}>
          <Text style={styles.emoji}>{meal.emoji}</Text>
        </View>
        <View>
          <Text style={styles.type}>{meal.type}</Text>
          <Text style={styles.name}>{meal.name}</Text>
        </View>
      </View>
      <Pill label={`${meal.calories} kcal`} variant={pillVariant} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: Theme.borderLight,
  },
  left: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 18 },
  type: { fontSize: 14, fontWeight: '500', color: Theme.text },
  name: { fontSize: 12, color: Theme.textSecondary },
});
