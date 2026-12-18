import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { CharacterViewer } from '@/features/character/character-viewer';
import { formatRunDate, useMyRuns } from '@/features/run/use-my-runs';
import { useAuth } from '@/lib/auth';

const ORANGE = '#ff6600';
const BLUE = '#60a5fa';
const PAGE_SIZE = 5;

export default function HomeScreen() {
  const { userData, signOut } = useAuth();
  const { runs, totals, loading } = useMyRuns();
  const [visible, setVisible] = useState(PAGE_SIZE);

  const confirmSignOut = () =>
    Alert.alert('로그아웃할까요?', undefined, [
      { text: '취소', style: 'cancel' },
      { text: '로그아웃', style: 'destructive', onPress: signOut },
    ]);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <View style={styles.header}>
          <ThemedText style={styles.brand}>RUN</ThemedText>
          <Pressable accessibilityRole="button" onPress={confirmSignOut} hitSlop={12}>
            <ThemedText type="small" themeColor="textSecondary">
              로그아웃
            </ThemedText>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.heroFrame}>
            <CharacterViewer tint={userData?.avatar_color} style={styles.hero} />
          </View>

          <ThemedText style={styles.nickname}>{userData?.nickname ?? 'Runner'}</ThemedText>

          <View style={styles.stats}>
            <BigStat value={totals.total.toFixed(2)} unit="km" label="토탈 거리" size={56} />
            <View style={styles.statRow}>
              <BigStat value={totals.outdoor.toFixed(2)} unit="km" label="실외 총주행거리" size={32} />
              <BigStat value={totals.indoor.toFixed(2)} unit="km" label="실내 총주행거리" size={32} />
            </View>
            <View style={styles.statRow}>
              <BigStat value={totals.avgDistance.toFixed(2)} unit="km" label="평균 주행거리" size={32} color={BLUE} />
              <BigStat value={totals.avgPace} unit="/km" label="평균 페이스" size={32} color={BLUE} />
            </View>
          </View>

          <ThemedText type="subtitle" style={styles.sectionTitle}>
            최근 활동 기록
          </ThemedText>

          {loading ? (
            <ActivityIndicator style={styles.loading} />
          ) : runs.length === 0 ? (
            <ThemedView type="backgroundElement" style={styles.empty}>
              <ThemedText themeColor="textSecondary">아직 활동 기록이 없습니다.</ThemedText>
            </ThemedView>
          ) : (
            runs.slice(0, visible).map((run) => (
              <View key={run.id} style={styles.runRow}>
                <View style={styles.runMain}>
                  <ThemedText type="small" themeColor="textSecondary">
                    {formatRunDate(run.timestamp)}
                  </ThemedText>
                  <ThemedText style={styles.runType}>
                    {run.kind === 'outdoor' ? '실외' : '실내'} 런닝
                  </ThemedText>
                </View>
                <ThemedText style={styles.runDistance}>{run.distance.toFixed(2)} km</ThemedText>
                <ThemedText style={styles.runPace}>{run.avgPace}</ThemedText>
              </View>
            ))
          )}

          {runs.length > visible && (
            <Pressable
              accessibilityRole="button"
              onPress={() => setVisible(visible + PAGE_SIZE)}
              style={styles.more}>
              <ThemedText type="small" themeColor="textSecondary">
                더 보기
              </ThemedText>
            </Pressable>
          )}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

function BigStat({
  value,
  unit,
  label,
  size,
  color,
}: {
  value: string;
  unit: string;
  label: string;
  size: number;
  color?: string;
}) {
  return (
    <View style={styles.bigStat}>
      <ThemedText
        style={[styles.bigValue, { fontSize: size, lineHeight: size * 1.15 }, color && { color }]}>
        {value} <ThemedText themeColor="textSecondary" style={styles.unit}>{unit}</ThemedText>
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, flexDirection: 'row', justifyContent: 'center' },
  safeArea: { flex: 1, maxWidth: MaxContentWidth },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
  },
  brand: { fontSize: 22, fontWeight: '900', fontStyle: 'italic', letterSpacing: -0.5 },
  scroll: {
    paddingHorizontal: Spacing.four,
    paddingBottom: BottomTabInset + Spacing.five,
    gap: Spacing.three,
  },
  heroFrame: {
    alignSelf: 'center',
    width: 256,
    height: 256,
    marginTop: Spacing.three,
    borderRadius: 48,
    borderWidth: 4,
    borderColor: ORANGE,
    backgroundColor: '#262626',
    overflow: 'hidden',
  },
  hero: { flex: 1 },
  nickname: {
    marginTop: Spacing.three,
    fontSize: 40,
    lineHeight: 46,
    fontWeight: '900',
    fontStyle: 'italic',
  },
  stats: { gap: Spacing.four },
  statRow: { flexDirection: 'row', gap: Spacing.four },
  bigStat: { flex: 1, gap: 4 },
  bigValue: { fontWeight: '900', letterSpacing: -1, fontVariant: ['tabular-nums'] },
  unit: { fontSize: 16, fontWeight: '700' },
  sectionTitle: { marginTop: Spacing.four },
  loading: { paddingVertical: Spacing.four },
  empty: { padding: Spacing.four, borderRadius: Spacing.four, alignItems: 'center' },
  runRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#ffffff22',
  },
  runMain: { flex: 1, gap: 2 },
  runType: { fontWeight: '800' },
  runDistance: { fontSize: 18, fontWeight: '900', fontVariant: ['tabular-nums'] },
  runPace: {
    width: 64,
    textAlign: 'right',
    fontSize: 18,
    fontWeight: '900',
    color: BLUE,
    fontVariant: ['tabular-nums'],
  },
  more: { alignItems: 'center', paddingVertical: Spacing.three },
});
