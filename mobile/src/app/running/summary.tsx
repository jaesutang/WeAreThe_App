import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { formatDuration } from '@/features/run/geo';
import { RunMap } from '@/features/run/run-map';
import { saveRun } from '@/features/run/run-service';
import { runStore, useRun } from '@/features/run/run-store';
import { Stat } from '@/features/run/stat';
import { useAuth } from '@/lib/auth';

const ORANGE = '#ff6600';

export default function RunSummaryScreen() {
  const { user, userData } = useAuth();
  const run = useRun();
  const [saving, setSaving] = useState(false);

  const leave = () => {
    runStore.reset();
    router.dismissTo('/run');
  };

  const save = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await saveRun(user.uid, !!userData, run);
      leave();
    } catch (error) {
      console.error('Failed to save run', error);
      Alert.alert('저장 실패', '기록을 저장하지 못했습니다. 네트워크를 확인하고 다시 시도해 주세요.');
      setSaving(false);
    }
  };

  const discard = () =>
    Alert.alert('기록을 삭제할까요?', '이 런닝 기록은 저장되지 않습니다.', [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: leave },
    ]);

  return (
    <ThemedView style={styles.container}>
      <View style={styles.mapArea}>
        {run.route.length >= 2 ? (
          <RunMap route={run.route} />
        ) : (
          <View style={styles.centered}>
            <ThemedText themeColor="textSecondary">기록된 경로가 없습니다.</ThemedText>
          </View>
        )}
      </View>

      <SafeAreaView edges={['bottom']} style={styles.panel}>
        <ThemedText type="subtitle" style={styles.title}>
          런닝 완료
        </ThemedText>
        <Stat label="킬로미터" value={run.distanceKm.toFixed(2)} large />
        <View style={styles.row}>
          <Stat label="시간" value={formatDuration(run.elapsedSec)} />
          <Stat label="평균 페이스" value={run.avgPace} />
        </View>

        <View style={styles.row}>
          <Pressable
            accessibilityRole="button"
            disabled={saving}
            onPress={discard}
            style={({ pressed }) => [styles.button, styles.secondary, pressed && styles.pressed]}>
            <ThemedText style={styles.secondaryText}>삭제</ThemedText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={saving}
            onPress={save}
            style={({ pressed }) => [styles.button, styles.primary, pressed && styles.pressed]}>
            {saving ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <ThemedText style={styles.primaryText}>저장</ThemedText>
            )}
          </Pressable>
        </View>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  mapArea: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  panel: { paddingHorizontal: Spacing.four, paddingTop: Spacing.four, gap: Spacing.four },
  title: { textAlign: 'center' },
  row: { flexDirection: 'row', gap: Spacing.three },
  button: {
    flex: 1,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: ORANGE },
  primaryText: { color: '#ffffff', fontSize: 18, fontWeight: '700' },
  secondary: { borderWidth: 2, borderColor: ORANGE },
  secondaryText: { color: ORANGE, fontSize: 18, fontWeight: '700' },
  pressed: { opacity: 0.7 },
});
