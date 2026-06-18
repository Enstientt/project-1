import { useRouter } from 'expo-router';
import { useState } from 'react';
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
import { api } from '@/lib/api';

const MEAL_TYPES = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];
const EMOJIS = ['🥣', '🥗', '🍗', '🍫', '🥤', '🍎', '🥪', '🍽️'];

export default function LogMealScreen() {
  const router = useRouter();
  const [type, setType] = useState('Snack');
  const [name, setName] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [emoji, setEmoji] = useState('🍽️');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!name.trim() || !calories) {
      Alert.alert('Missing info', 'Enter a meal name and calories.');
      return;
    }

    setSaving(true);
    try {
      await api.logMeal({
        type,
        name: name.trim(),
        calories: Number(calories),
        protein: protein ? Number(protein) : 0,
        carbs: carbs ? Number(carbs) : 0,
        fat: fat ? Number(fat) : 0,
        emoji,
      });
      Alert.alert('Logged', 'Meal added to today\'s log.');
      router.back();
    } catch {
      Alert.alert('Error', 'Could not save meal. Is the API running?');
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
        <Text style={styles.title}>Log a meal</Text>
        <View style={{ width: 50 }} />
      </View>

      <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.section}>Meal type</Text>
        <View style={styles.chips}>
          {MEAL_TYPES.map((t) => (
            <Pressable
              key={t}
              style={[styles.chip, type === t && styles.chipActive]}
              onPress={() => setType(t)}>
              <Text style={[styles.chipText, type === t && styles.chipTextActive]}>{t}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.section}>Emoji</Text>
        <View style={styles.chips}>
          {EMOJIS.map((e) => (
            <Pressable
              key={e}
              style={[styles.emojiChip, emoji === e && styles.chipActive]}
              onPress={() => setEmoji(e)}>
              <Text style={{ fontSize: 20 }}>{e}</Text>
            </Pressable>
          ))}
        </View>

        <Field label="Meal name" value={name} onChangeText={setName} placeholder="e.g. Grilled chicken salad" />
        <Field label="Calories (kcal)" value={calories} onChangeText={setCalories} keyboardType="numeric" placeholder="520" />
        <Field label="Protein (g)" value={protein} onChangeText={setProtein} keyboardType="numeric" placeholder="optional" />
        <Field label="Carbs (g)" value={carbs} onChangeText={setCarbs} keyboardType="numeric" placeholder="optional" />
        <Field label="Fat (g)" value={fat} onChangeText={setFat} keyboardType="numeric" placeholder="optional" />

        <PrimaryButton label={saving ? 'Saving…' : 'Add to today\'s log'} onPress={save} disabled={saving} />

        <Pressable style={styles.scanLink} onPress={() => router.replace('/(tabs)/scanner')}>
          <Text style={styles.scanLinkText}>Or scan a product barcode →</Text>
        </Pressable>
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
  section: { fontSize: 13, fontWeight: '500', color: Theme.textSecondary, marginBottom: 8, marginTop: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Theme.background,
    borderWidth: 1,
    borderColor: Theme.border,
  },
  chipActive: { backgroundColor: Theme.primaryLight, borderColor: Theme.primary },
  chipText: { fontSize: 13, color: Theme.textSecondary },
  chipTextActive: { color: Theme.primaryDark, fontWeight: '500' },
  emojiChip: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.background,
    borderWidth: 1,
    borderColor: Theme.border,
  },
  scanLink: { marginTop: 16, alignItems: 'center' },
  scanLinkText: { color: Theme.primary, fontSize: 14, fontWeight: '500' },
});
