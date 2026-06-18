import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Field, PrimaryButton } from '@/components/ui/Form';
import { Theme } from '@/constants/Theme';
import { api, Profile } from '@/lib/api';

export default function EditGoalsScreen() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [goal, setGoal] = useState('Weight loss');
  const [dailyCalories, setDailyCalories] = useState('2000');
  const [currentWeight, setCurrentWeight] = useState('82');
  const [goalWeight, setGoalWeight] = useState('75');
  const [heightCm, setHeightCm] = useState('175');
  const [proteinTarget, setProteinTarget] = useState('120');
  const [carbsTarget, setCarbsTarget] = useState('200');
  const [fatTarget, setFatTarget] = useState('65');
  const [allergies, setAllergies] = useState('gluten');
  const [preferences, setPreferences] = useState('high protein, low sugar');

  useEffect(() => {
    api.getProfile().then((res) => {
      const p: Profile = res.profile;
      setGoal(p.goal);
      setDailyCalories(String(p.dailyCalories));
      setCurrentWeight(String(p.currentWeight));
      setGoalWeight(String(p.goalWeight));
      setHeightCm(String(p.heightCm));
      setProteinTarget(String(p.proteinTarget));
      setCarbsTarget(String(p.carbsTarget));
      setFatTarget(String(p.fatTarget));
      setAllergies(p.allergies.join(', '));
      setPreferences(p.preferences.join(', '));
    }).catch(() => {});
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await api.updateProfile({
        goal,
        dailyCalories: Number(dailyCalories),
        currentWeight: Number(currentWeight),
        goalWeight: Number(goalWeight),
        heightCm: Number(heightCm),
        proteinTarget: Number(proteinTarget),
        carbsTarget: Number(carbsTarget),
        fatTarget: Number(fatTarget),
        allergies: allergies.split(',').map((s) => s.trim()).filter(Boolean),
        preferences: preferences.split(',').map((s) => s.trim()).filter(Boolean),
      });
      await api.logWeight(Number(currentWeight));
      Alert.alert('Saved', 'Your goals and preferences were updated.');
      router.back();
    } catch {
      Alert.alert('Error', 'Could not save. Is the API running?');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>← Back</Text>
        </Pressable>
        <Text style={styles.title}>Update my goals</Text>
        <View style={{ width: 50 }} />
      </View>

      <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled">
        <Field label="Goal" value={goal} onChangeText={setGoal} placeholder="Weight loss" />
        <Field label="Daily calories" value={dailyCalories} onChangeText={setDailyCalories} keyboardType="numeric" />
        <Field label="Current weight (kg)" value={currentWeight} onChangeText={setCurrentWeight} keyboardType="numeric" />
        <Field label="Goal weight (kg)" value={goalWeight} onChangeText={setGoalWeight} keyboardType="numeric" />
        <Field label="Height (cm)" value={heightCm} onChangeText={setHeightCm} keyboardType="numeric" />
        <Field label="Protein target (g)" value={proteinTarget} onChangeText={setProteinTarget} keyboardType="numeric" />
        <Field label="Carbs target (g)" value={carbsTarget} onChangeText={setCarbsTarget} keyboardType="numeric" />
        <Field label="Fat target (g)" value={fatTarget} onChangeText={setFatTarget} keyboardType="numeric" />
        <Field
          label="Allergies (comma-separated)"
          value={allergies}
          onChangeText={setAllergies}
          placeholder="gluten, peanuts"
        />
        <Field
          label="Preferences (comma-separated)"
          value={preferences}
          onChangeText={setPreferences}
          placeholder="high protein, low sugar"
        />
        <PrimaryButton label={saving ? 'Saving…' : 'Save changes'} onPress={save} disabled={saving} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Theme.backgroundSecondary },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  back: { color: Theme.primary, fontSize: 15 },
  title: { fontSize: 17, fontWeight: '500', color: Theme.text },
  scroll: { paddingHorizontal: 16, paddingBottom: 24 },
});
