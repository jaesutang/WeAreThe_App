import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { ORANGE } from '@/features/crew/crew-ui';
import { useCrewMembers, useCrewRunRecords } from '@/features/crew/use-crews';
import { formatDuration } from '@/features/run/geo';
import { formatRunDate } from '@/features/run/use-my-runs';

export default function CrewRecordsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { records, loading } = useCrewRunRecords(id);
  const members = useCrewMembers(id);
  const nameOf = (uid: string) => members.find((m) => m.uid === uid)?.nickname ?? '알 수 없음';

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['bottom']} style={styles.container}>
        {loading ? (
          <ActivityIndicator style={{ marginTop: Spacing.five }} />
        ) : (
          <FlatList
            data={records}
            keyExtractor={(r) => r.id}
            contentContainerStyle={styles.list}
            ListEmptyComponent={
              <ThemedText themeColor="textSecondary" style={styles.empty}>
                아직 등록된 크루 런닝 기록이 없습니다.
              </ThemedText>
            }
            renderItem={({ item }) => (
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <ThemedText style={styles.cardTitle}>크루 런닝 완료!</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {formatRunDate(item.timestamp)}
                  </ThemedText>
                </View>
                <View style={styles.stats}>
                  <Stat value={`${item.distance.toFixed(2)} km`} label="거리" />
                  <Stat value={formatDuration(item.time)} label="시간" />
                  <Stat value={item.avgPace || '-'} label="평균 페이스" />
                </View>
                <ThemedText type="small" themeColor="textSecondary">
                  함께한 크루원: {item.participants.map(nameOf).join(', ') || '-'}
                </ThemedText>
              </View>
            )}
          />
        )}
      </SafeAreaView>
    </ThemedView>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ flex: 1 }}>
      <ThemedText style={styles.statValue}>{value}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  list: { padding: Spacing.four, gap: Spacing.three },
  empty: { textAlign: 'center', marginTop: Spacing.five },
  card: { padding: Spacing.four, borderRadius: Spacing.four, backgroundColor: '#ffffff0d', gap: Spacing.three },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontWeight: '900', color: ORANGE },
  stats: { flexDirection: 'row', gap: Spacing.two },
  statValue: { fontSize: 18, fontWeight: '900', fontVariant: ['tabular-nums'] },
});
