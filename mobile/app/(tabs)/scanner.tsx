import { CameraView, useCameraPermissions } from 'expo-camera';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card, Pill, SectionTitle } from '@/components/ui/Card';
import { Theme } from '@/constants/Theme';
import { api, ProductScan } from '@/lib/api';

const DEMO_BARCODE = '3017620422003';

type RecentScan = {
  id: string;
  productName: string;
  calories: number;
  verdict: string;
  emoji: string;
};

function verdictLabel(v: string) {
  if (v === 'good') return 'Good ✓';
  if (v === 'limit') return 'Limit';
  return 'OK';
}

function verdictVariant(v: string): 'green' | 'amber' | 'red' {
  if (v === 'good') return 'green';
  if (v === 'limit') return 'red';
  return 'amber';
}

export default function ScannerScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanning, setScanning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<(ProductScan & { barcode: string }) | null>(null);
  const [recent, setRecent] = useState<RecentScan[]>([]);

  const loadRecent = useCallback(async () => {
    try {
      const data = await api.getRecentScans();
      setRecent(data);
    } catch {
      setRecent([]);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadRecent();
    }, [loadRecent])
  );

  const lookup = async (barcode: string) => {
    setLoading(true);
    setScanning(false);
    try {
      const data = await api.lookupProduct(barcode);
      setResult({ ...data, barcode });
    } catch {
      Alert.alert('Not found', 'Product not in Open Food Facts. Try another barcode.');
    } finally {
      setLoading(false);
    }
  };

  const addToLog = async () => {
    if (!result) return;
    try {
      await api.logProduct(result);
      Alert.alert('Added', `✅ ${result.product.name} added to today's log!`);
      setResult(null);
      loadRecent();
    } catch {
      Alert.alert('Error', 'Could not add to log. Is the API running?');
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Product Scanner</Text>
      </View>

      <ScrollView style={styles.scroll}>
        {scanning && permission?.granted ? (
          <View style={styles.cameraWrap}>
            <CameraView
              style={styles.camera}
              barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
              onBarcodeScanned={({ data }) => lookup(data)}
            />
            <Pressable style={styles.cancelScan} onPress={() => setScanning(false)}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </View>
        ) : !result ? (
          <Pressable
            style={styles.scanZone}
            onPress={async () => {
              if (!permission?.granted) {
                const res = await requestPermission();
                if (!res.granted) {
                  Alert.alert('Camera needed', 'Allow camera access to scan barcodes.');
                  return;
                }
              }
              setScanning(true);
            }}>
            <Text style={styles.scanIcon}>📷</Text>
            <Text style={styles.scanTitle}>Scan a barcode</Text>
            <Text style={styles.scanDesc}>
              Point your camera at any food product to get nutritional info instantly
            </Text>
            <Pressable style={styles.simBtn} onPress={() => lookup(DEMO_BARCODE)}>
              <Text style={styles.simBtnText}>Simulate scan</Text>
            </Pressable>
          </Pressable>
        ) : null}

        {loading && <ActivityIndicator color={Theme.primary} style={{ marginVertical: 20 }} />}

        {result && (
          <Card>
            <View style={styles.productHeader}>
              <View style={styles.productEmoji}>
                <Text style={{ fontSize: 28 }}>{result.product.emoji}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.productName}>{result.product.name}</Text>
                <Text style={styles.productServing}>{result.product.serving}</Text>
              </View>
              <Pill label={verdictLabel(result.verdict)} variant={verdictVariant(result.verdict)} />
            </View>

            <View style={styles.statGrid}>
              {[
                ['Calories', `${result.product.calories}`, 'kcal'],
                ['Protein', `${result.product.protein}g`, ''],
                ['Carbs', `${result.product.carbs}g`, ''],
                ['Fat', `${result.product.fat}g`, ''],
              ].map(([label, val, unit]) => (
                <View key={label} style={styles.statCard}>
                  <Text style={styles.statLabel}>{label}</Text>
                  <Text style={[styles.statVal, label === 'Calories' && { color: Theme.primary }]}>{val}</Text>
                  {!!unit && <Text style={styles.statUnit}>{unit}</Text>}
                </View>
              ))}
            </View>

            <View style={styles.verdictBox}>
              <Text style={styles.verdictTitle}>✨ AI verdict</Text>
              <Text style={styles.verdictText}>{result.aiVerdict}</Text>
            </View>

            <Pressable style={styles.primaryBtn} onPress={addToLog}>
              <Text style={styles.primaryBtnText}>Add to today's log</Text>
            </Pressable>
            <Pressable style={styles.outlineBtn} onPress={() => setResult(null)}>
              <Text style={styles.outlineBtnText}>Scan another</Text>
            </Pressable>
          </Card>
        )}

        <SectionTitle>Recent scans</SectionTitle>
        <Card>
          {recent.length === 0 ? (
            <Text style={styles.empty}>No scans yet</Text>
          ) : (
            recent.map((item) => (
              <View key={item.id} style={styles.recentRow}>
                <View style={styles.recentLeft}>
                  <View style={styles.recentEmoji}>
                    <Text>{item.emoji}</Text>
                  </View>
                  <View>
                    <Text style={styles.recentName}>{item.productName}</Text>
                    <Text style={styles.recentCal}>{item.calories} kcal</Text>
                  </View>
                </View>
                <Pill label={verdictLabel(item.verdict)} variant={verdictVariant(item.verdict)} />
              </View>
            ))
          )}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Theme.backgroundSecondary },
  header: { paddingHorizontal: 16, paddingVertical: 10 },
  title: { fontSize: 18, fontWeight: '500', color: Theme.text },
  scroll: { flex: 1, paddingHorizontal: 16 },
  scanZone: {
    backgroundColor: Theme.background,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: Theme.primaryMuted,
    borderRadius: Theme.radiusLg,
    padding: 36,
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  scanIcon: { fontSize: 48 },
  scanTitle: { fontSize: 15, fontWeight: '500', color: Theme.text },
  scanDesc: { fontSize: 13, color: Theme.textSecondary, textAlign: 'center' },
  simBtn: {
    marginTop: 8,
    backgroundColor: Theme.primary,
    paddingHorizontal: 28,
    paddingVertical: 10,
    borderRadius: Theme.radiusMd,
  },
  simBtnText: { color: '#fff', fontWeight: '500' },
  cameraWrap: { height: 220, borderRadius: Theme.radiusLg, overflow: 'hidden', marginBottom: 12 },
  camera: { flex: 1 },
  cancelScan: { position: 'absolute', bottom: 10, alignSelf: 'center', backgroundColor: '#0008', padding: 8, borderRadius: 8 },
  cancelText: { color: '#fff' },
  productHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  productEmoji: {
    width: 52,
    height: 52,
    borderRadius: 10,
    backgroundColor: Theme.amberBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  productName: { fontSize: 15, fontWeight: '500', color: Theme.text },
  productServing: { fontSize: 12, color: Theme.textSecondary },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  statCard: {
    width: '47%',
    backgroundColor: Theme.backgroundSecondary,
    borderRadius: Theme.radiusMd,
    padding: 12,
  },
  statLabel: { fontSize: 12, color: Theme.textSecondary, marginBottom: 4 },
  statVal: { fontSize: 20, fontWeight: '500', color: Theme.text },
  statUnit: { fontSize: 11, color: Theme.textTertiary },
  verdictBox: {
    backgroundColor: Theme.primaryLight,
    borderRadius: Theme.radiusMd,
    padding: 10,
    marginBottom: 12,
  },
  verdictTitle: { fontSize: 13, fontWeight: '500', color: Theme.primaryDark, marginBottom: 4 },
  verdictText: { fontSize: 13, color: '#085041', lineHeight: 20 },
  primaryBtn: {
    backgroundColor: Theme.primary,
    borderRadius: Theme.radiusMd,
    padding: 12,
    alignItems: 'center',
    marginBottom: 8,
  },
  primaryBtnText: { color: '#fff', fontWeight: '500', fontSize: 15 },
  outlineBtn: {
    borderWidth: 1,
    borderColor: Theme.primary,
    borderRadius: Theme.radiusMd,
    padding: 10,
    alignItems: 'center',
  },
  outlineBtnText: { color: Theme.primary, fontWeight: '500' },
  recentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: Theme.borderLight,
  },
  recentLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  recentEmoji: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Theme.amberBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentName: { fontSize: 14, fontWeight: '500', color: Theme.text },
  recentCal: { fontSize: 12, color: Theme.textSecondary },
  empty: { fontSize: 13, color: Theme.textSecondary, textAlign: 'center', padding: 12 },
});
