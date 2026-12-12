import * as Brightness from 'expo-brightness';
import { useKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { CharacterViewer } from '@/features/character/character-viewer';
import { QrCode } from '@/features/indoor/qr-code';
import { formatDuration } from '@/features/run/geo';
import { Stat } from '@/features/run/stat';
import { useMyRuns } from '@/features/run/use-my-runs';
import { useAuth } from '@/lib/auth';

const ORANGE = '#ff6600';
/** Allow for a machine clock that runs a little behind the phone. */
const CLOCK_SKEW_MS = 60_000;

/**
 * Indoor run: shows a QR code that the Unity treadmill app scans to summon
 * this user's character. The payload is the uid, which is what
 * QRcode_Reader.cs in the Unity project reads today.
 *
 * When the machine saves an indoor run to users/{uid}/runs, the result
 * appears here.
 */
export default function IndoorRunScreen() {
  useKeepAwake();
  useMaxBrightness();

  const { user, userData } = useAuth();
  const { runs } = useMyRuns();
  const { width } = useWindowDimensions();
  const [openedAt] = useState(() => Date.now());

  const finished = useMemo(
    () =>
      runs.find(
        (run) =>
          run.kind === 'indoor' &&
          run.timestamp != null &&
          run.timestamp.toMillis() >= openedAt - CLOCK_SKEW_MS,
      ),
    [runs, openedAt],
  );

  if (!user) return null;

  const qrSize = Math.min(width - Spacing.four * 4, 340);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="닫기"
            onPress={() => router.back()}
            hitSlop={12}
            style={styles.close}>
            <ThemedText style={styles.closeText}>✕</ThemedText>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText style={styles.title}>실내 런닝</ThemedText>

          {finished ? (
            <View style={styles.result}>
              <CharacterViewer style={styles.character} />
              <ThemedText style={styles.resultTitle}>런닝 완료!</ThemedText>
              <View style={styles.stats}>
                <Stat label="거리" value={`${finished.distance.toFixed(2)} km`} />
                <Stat label="시간" value={formatDuration(finished.duration)} />
                <Stat label="평균 페이스" value={`${finished.avgPace}/km`} />
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.back()}
                style={({ pressed }) => [styles.doneButton, pressed && { opacity: 0.8 }]}>
                <ThemedText style={styles.doneText}>확인</ThemedText>
              </Pressable>
            </View>
          ) : (
            <>
              <View style={styles.qrCard}>
                <QrCode value={user.uid} size={qrSize} />
                <ThemedText style={styles.nickname}>{userData?.nickname ?? 'Runner'}</ThemedText>
                <ThemedText style={styles.hint}>머신의 스캐너에 QR 코드를 비춰주세요.</ThemedText>
              </View>

              <View style={styles.waiting}>
                <ActivityIndicator color={ORANGE} />
                <ThemedText themeColor="textSecondary">연동 대기 중…</ThemedText>
              </View>
              <ThemedText type="small" themeColor="textSecondary" style={styles.note}>
                머신에서 달리기를 마치면 기록이 여기에 표시됩니다.
              </ThemedText>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

/** Turns the screen to full brightness so the scanner reads the code, then restores it. */
function useMaxBrightness() {
  useEffect(() => {
    if (Platform.OS === 'web') return;
    let previous: number | null = null;
    let cancelled = false;
    (async () => {
      try {
        previous = await Brightness.getBrightnessAsync();
        if (!cancelled) await Brightness.setBrightnessAsync(1);
      } catch (error) {
        console.warn('Could not change brightness', error);
      }
    })();
    return () => {
      cancelled = true;
      if (previous != null) Brightness.setBrightnessAsync(previous).catch(() => {});
    };
  }, []);
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  topBar: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: Spacing.four },
  close: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { fontSize: 18 },
  content: { alignItems: 'center', padding: Spacing.four, gap: Spacing.four },
  title: { fontSize: 32, lineHeight: 40, fontWeight: '900' },
  qrCard: {
    backgroundColor: '#ffffff',
    borderRadius: Spacing.four,
    padding: Spacing.three,
    alignItems: 'center',
    gap: Spacing.one,
  },
  nickname: { color: '#111111', fontSize: 24, lineHeight: 30, fontWeight: '800', marginTop: Spacing.two },
  hint: { color: '#666666', textAlign: 'center', marginBottom: Spacing.two },
  waiting: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  note: { textAlign: 'center' },
  result: { alignItems: 'center', gap: Spacing.four, width: '100%' },
  character: { width: 220, height: 220 },
  resultTitle: { fontSize: 28, lineHeight: 34, fontWeight: '800', color: ORANGE },
  stats: { flexDirection: 'row', justifyContent: 'space-around', width: '100%' },
  doneButton: {
    alignSelf: 'stretch',
    height: 60,
    borderRadius: 30,
    backgroundColor: ORANGE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneText: { color: '#ffffff', fontSize: 18, fontWeight: '700' },
});
