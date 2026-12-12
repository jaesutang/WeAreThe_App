import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { formatDuration, type LatLngPoint } from '@/features/run/geo';
import {
  LocationPermissionError,
  prepareLocation,
  startTracking,
  stopTracking,
  type TrackingMode,
} from '@/features/run/location-source';
import { RunMap } from '@/features/run/run-map';
import { beginLiveSession, endLiveSession } from '@/features/run/run-service';
import { runStore, useRun } from '@/features/run/run-store';
import { Stat } from '@/features/run/stat';
import { useAuth } from '@/lib/auth';

const COUNTDOWN_FROM = 3;
const ORANGE = '#ff6600';

export default function ActiveRunScreen() {
  const { user, userData } = useAuth();
  const { shared } = useLocalSearchParams<{ shared?: string }>();
  const run = useRun();
  const [startPosition, setStartPosition] = useState<LatLngPoint | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [mode, setMode] = useState<TrackingMode | null>(null);
  const [finishing, setFinishing] = useState(false);
  const started = useRef(false);

  // 1. Permission + first fix, then count down.
  useEffect(() => {
    let cancelled = false;
    prepareLocation()
      .then((location) => {
        if (cancelled) return;
        setStartPosition({ lat: location.coords.latitude, lng: location.coords.longitude });
        setCountdown(COUNTDOWN_FROM);
      })
      .catch((error) => {
        if (cancelled) return;
        const message =
          error instanceof LocationPermissionError ? error.message : '현재 위치를 가져오지 못했습니다.';
        Alert.alert('위치 오류', message, [{ text: '확인', onPress: () => router.back() }]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // 2. Countdown → start recording.
  useEffect(() => {
    if (countdown === null) return;
    if (countdown > 0) {
      const id = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(id);
    }
    if (started.current || !user) return;
    started.current = true;
    setCountdown(null);

    runStore.start();
    startTracking()
      .then(setMode)
      .catch((error) => {
        console.error('Failed to start location tracking', error);
        Alert.alert('위치 오류', '위치 추적을 시작하지 못했습니다.');
      });
    beginLiveSession({
      uid: user.uid,
      userData,
      sharedCrewIds: shared ? shared.split(',').filter(Boolean) : [],
    }).catch((error) => console.error('Failed to start live session', error));
  }, [countdown, user, userData, shared]);

  const finish = async () => {
    if (!user) return;
    setFinishing(true);
    runStore.finish();
    await stopTracking().catch(() => {});
    await endLiveSession(user.uid, !!userData);
    router.replace('/running/summary');
  };

  const confirmFinish = () =>
    Alert.alert('런닝을 종료할까요?', undefined, [
      { text: '계속 달리기', style: 'cancel' },
      { text: '종료', style: 'destructive', onPress: finish },
    ]);

  const recording = finishing || run.status === 'running' || run.status === 'paused';
  const position = run.position ?? startPosition;

  return (
    <ThemedView style={styles.container}>
      <View style={styles.mapArea}>
        {position ? (
          <RunMap route={run.route} follow={position} />
        ) : (
          <View style={styles.centered}>
            <ActivityIndicator />
            <ThemedText themeColor="textSecondary">현재 위치를 찾는 중…</ThemedText>
          </View>
        )}
        {countdown !== null && countdown > 0 && (
          <View style={styles.countdown}>
            <ThemedText style={styles.countdownText}>{countdown}</ThemedText>
          </View>
        )}
      </View>

      <SafeAreaView edges={['bottom']} style={styles.panel}>
        {run.autoPaused && (
          <ThemedText type="small" themeColor="textSecondary" style={styles.note}>
            멈춤 감지 — 움직이면 다시 기록합니다
          </ThemedText>
        )}
        {mode === 'foreground' && (
          <ThemedText type="small" themeColor="textSecondary" style={styles.note}>
            앱을 켜둔 동안만 기록됩니다
          </ThemedText>
        )}

        <Stat label="킬로미터" value={run.distanceKm.toFixed(2)} large />
        <View style={styles.row}>
          <Stat label="시간" value={formatDuration(run.elapsedSec)} />
          <Stat label="현재 페이스" value={run.currentPace} />
          <Stat label="평균 페이스" value={run.avgPace} />
        </View>

        <View style={styles.row}>
          {recording ? (
            <>
              <Pressable
                accessibilityRole="button"
                disabled={finishing}
                onPress={run.status === 'paused' ? runStore.resume : runStore.pause}
                style={({ pressed }) => [styles.button, styles.secondary, pressed && styles.pressed]}>
                <ThemedText style={styles.secondaryText}>
                  {run.status === 'paused' ? '재개' : '일시정지'}
                </ThemedText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={finishing}
                onPress={confirmFinish}
                style={({ pressed }) => [styles.button, styles.primary, pressed && styles.pressed]}>
                {finishing ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <ThemedText style={styles.primaryText}>종료</ThemedText>
                )}
              </Pressable>
            </>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.back()}
              style={({ pressed }) => [styles.button, styles.secondary, pressed && styles.pressed]}>
              <ThemedText style={styles.secondaryText}>취소</ThemedText>
            </Pressable>
          )}
        </View>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  mapArea: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.two },
  countdown: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  countdownText: { color: '#ffffff', fontSize: 120, lineHeight: 140, fontWeight: '800' },
  panel: { paddingHorizontal: Spacing.four, paddingTop: Spacing.four, gap: Spacing.four },
  note: { textAlign: 'center' },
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
