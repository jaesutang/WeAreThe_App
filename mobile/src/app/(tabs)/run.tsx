import { router } from 'expo-router';
import { collection, limit, onSnapshot, orderBy, query, type Timestamp } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { formatDuration } from '@/features/run/geo';
import { useAuth } from '@/lib/auth';
import { db } from '@/lib/firebase';

interface PastRun {
  id: string;
  type?: string;
  distance: number;
  duration: number;
  avgPace?: string;
  timestamp?: Timestamp | null;
}

function formatDate(ts: Timestamp | null | undefined) {
  if (!ts || typeof ts.toDate !== 'function') return '';
  const d = ts.toDate();
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${d.getHours()}:${d
    .getMinutes()
    .toString()
    .padStart(2, '0')}`;
}

export default function RunTab() {
  const { user, userData } = useAuth();
  const [runs, setRuns] = useState<PastRun[]>([]);
  const [shareWithCrews, setShareWithCrews] = useState(true);
  const crewIds = userData?.crewIds ?? [];

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'users', user.uid, 'runs'), orderBy('timestamp', 'desc'), limit(20));
    return onSnapshot(
      q,
      (snap) => setRuns(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PastRun, 'id'>) }))),
      (error) => console.error('Failed to load runs', error),
    );
  }, [user]);

  const start = () =>
    router.push({
      pathname: '/running/active',
      params: { shared: shareWithCrews ? crewIds.join(',') : '' },
    });

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <FlatList
          data={runs}
          keyExtractor={(run) => run.id}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <View style={styles.header}>
              <ThemedText type="small" themeColor="textSecondary">
                누적 실외 거리
              </ThemedText>
              <ThemedText style={styles.total}>
                {(userData?.total_outdoor_dist ?? 0).toFixed(1)} km
              </ThemedText>

              {crewIds.length > 0 && (
                <ThemedView type="backgroundElement" style={styles.shareRow}>
                  <ThemedText style={styles.shareText}>내 크루에 실시간 위치 공유</ThemedText>
                  <Switch value={shareWithCrews} onValueChange={setShareWithCrews} />
                </ThemedView>
              )}

              <Pressable
                accessibilityRole="button"
                onPress={start}
                style={({ pressed }) => [styles.startButton, pressed && { opacity: 0.8 }]}>
                <ThemedText style={styles.startText}>실외 런닝 시작</ThemedText>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/running/indoor')}
                style={({ pressed }) => [styles.indoorButton, pressed && { opacity: 0.8 }]}>
                <ThemedText style={styles.indoorText}>실내 런닝 (QR 연동)</ThemedText>
              </Pressable>

              <ThemedText type="subtitle" style={styles.sectionTitle}>
                최근 기록
              </ThemedText>
            </View>
          }
          ListEmptyComponent={
            <ThemedText themeColor="textSecondary">아직 런닝 기록이 없습니다.</ThemedText>
          }
          renderItem={({ item }) => (
            <ThemedView type="backgroundElement" style={styles.runRow}>
              <View style={styles.runMain}>
                <ThemedText style={styles.runDistance}>{item.distance.toFixed(2)} km</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {formatDate(item.timestamp)} · {item.type?.toLowerCase() === 'indoor' ? '실내' : '실외'}
                </ThemedText>
              </View>
              <View style={styles.runSide}>
                <ThemedText>{formatDuration(item.duration)}</ThemedText>
                {item.avgPace ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    {item.avgPace}/km
                  </ThemedText>
                ) : null}
              </View>
            </ThemedView>
          )}
        />
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, flexDirection: 'row', justifyContent: 'center' },
  safeArea: { flex: 1, maxWidth: MaxContentWidth },
  list: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
    paddingBottom: BottomTabInset + Spacing.four,
    gap: Spacing.two,
  },
  header: { gap: Spacing.three, marginBottom: Spacing.two },
  total: { fontSize: 48, lineHeight: 56, fontWeight: '700' },
  shareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  shareText: { flex: 1 },
  startButton: {
    height: 64,
    borderRadius: 32,
    backgroundColor: '#ff6600',
    alignItems: 'center',
    justifyContent: 'center',
  },
  startText: { color: '#ffffff', fontSize: 20, fontWeight: '700' },
  indoorButton: {
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: '#ff6600',
    alignItems: 'center',
    justifyContent: 'center',
  },
  indoorText: { color: '#ff6600', fontSize: 18, fontWeight: '700' },
  sectionTitle: { marginTop: Spacing.three },
  runRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  runMain: { flex: 1, gap: 2 },
  runSide: { alignItems: 'flex-end', gap: 2 },
  runDistance: { fontSize: 20, fontWeight: '700' },
});
