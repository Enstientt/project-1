import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CalorieRing } from '@/components/CalorieRing';
import { MacroBar } from '@/components/MacroBar';
import { MealRow } from '@/components/MealRow';
import { WeeklyChart } from '@/components/WeeklyChart';
import { Card, SectionTitle } from '@/components/ui/Card';
import { Theme } from '@/constants/Theme';
import { api } from '@/lib/api';

export default function HomeScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('Youssef');
  const [meals, setMeals] = useState<Awaited<ReturnType<typeof api.getToday>>['meals']>([]);
  const [totals, setTotals] = useState({ calories: 0, protein: 0, carbs: 0, fat: 0 });
  const [tip, setTip] = useState('');
  const [targets, setTargets] = useState({ dailyCalories: 2000, proteinTarget: 120, carbsTarget: 200, fatTarget: 65 });
  const [weekly, setWeekly] = useState<{ label: string; calories: number }[]>([]);

  const load = useCallback(async () => {
    try {
      const [profileRes, todayRes, weeklyRes] = await Promise.all([
        api.getProfile(),
        api.getToday(),
        api.getWeekly(),
      ]);
      setName(profileRes.user.name);
      setMeals(todayRes.meals);
      setTotals(todayRes.totals);
      setTip(todayRes.tip);
      if (todayRes.targets) {
        setTargets({
          dailyCalories: todayRes.targets.dailyCalories,
          proteinTarget: todayRes.targets.proteinTarget,
          carbsTarget: todayRes.targets.carbsTarget,
          fatTarget: todayRes.targets.fatTarget,
        });
      }
      setWeekly(weeklyRes);
    } catch {
      setTip('Start the API server to load live data. Showing offline state.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning 👋';
    if (h < 17) return 'Good afternoon 👋';
    return 'Good evening 👋';
  };

  const initials = name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>{greeting()}</Text>
          <Text style={styles.name}>{name}</Text>
        </View>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator color={Theme.primary} style={{ marginTop: 40 }} />
      ) : (
        <ScrollView
          style={styles.scroll}
          refreshControl={<RefreshControl refreshing={false} onRefresh={load} tintColor={Theme.primary} />}>
          <Card>
            <Text style={styles.cardTitle}>Today's calories</Text>
            <View style={styles.calorieRow}>
              <CalorieRing current={totals.calories} target={targets.dailyCalories} />
              <View style={{ flex: 1 }}>
                <MacroBar label="Protein" value={totals.protein} target={targets.proteinTarget} color={Theme.primary} />
                <MacroBar label="Carbs" value={totals.carbs} target={targets.carbsTarget} color={Theme.amber} />
                <MacroBar label="Fat" value={totals.fat} target={targets.fatTarget} color={Theme.orange} />
              </View>
            </View>
          </Card>

          <Card style={styles.tipCard}>
            <View style={styles.tipRow}>
              <Text style={styles.tipIcon}>✨</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.tipTitle}>AI tip of the day</Text>
                <Text style={styles.tipText}>{tip}</Text>
              </View>
            </View>
          </Card>

          <SectionTitle>Today's meals</SectionTitle>
          <Card>
            {meals.map((meal) => (
              <MealRow
                key={meal.id}
                meal={meal}
                onDelete={async (id) => {
                  try {
                    await api.deleteMeal(id);
                    load();
                  } catch {
                    setTip('Could not remove meal.');
                  }
                }}
              />
            ))}
            <Pressable style={styles.outlineBtn} onPress={() => router.push('/log-meal' as Href)}>
              <Text style={styles.outlineBtnText}>+ Log a meal</Text>
            </Pressable>
          </Card>

          <SectionTitle>Weekly trend</SectionTitle>
          <Card>
            <WeeklyChart data={weekly} />
          </Card>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Theme.backgroundSecondary },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 4,
  },
  greeting: { fontSize: 13, color: Theme.textSecondary },
  name: { fontSize: 18, fontWeight: '500', color: Theme.text },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Theme.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontWeight: '500', color: Theme.primaryDark, fontSize: 14 },
  scroll: { flex: 1, paddingHorizontal: 16 },
  cardTitle: { fontSize: 14, fontWeight: '500', color: Theme.text, marginBottom: 10 },
  calorieRow: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  tipCard: { borderLeftWidth: 3, borderLeftColor: Theme.primary, borderRadius: 0 },
  tipRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  tipIcon: { fontSize: 20, color: Theme.primary },
  tipTitle: { fontSize: 13, fontWeight: '500', color: Theme.text, marginBottom: 4 },
  tipText: { fontSize: 13, color: Theme.textSecondary, lineHeight: 20 },
  outlineBtn: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: Theme.primary,
    borderRadius: Theme.radiusMd,
    padding: 10,
    alignItems: 'center',
  },
  outlineBtnText: { color: Theme.primary, fontWeight: '500', fontSize: 14 },
});
