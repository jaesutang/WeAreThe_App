import { Link, router } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { Button, CrewAvatar, NeedsProfile, ORANGE } from '@/features/crew/crew-ui';
import { useMyCrews } from '@/features/crew/use-crews';
import { useAuth } from '@/lib/auth';

export default function CrewTab() {
  const { user, userData } = useAuth();
  const { crews, loading } = useMyCrews();

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <View style={styles.header}>
          <View>
            <ThemedText type="small" themeColor="textSecondary">
              MY CREWS
            </ThemedText>
            <ThemedText style={styles.title}>Crews</ThemedText>
          </View>
          {userData && (
            <View style={styles.headerButtons}>
              <Button variant="ghost" label="검색" onPress={() => router.push('/crew/search')} />
              <Button label="+ 만들기" onPress={() => router.push('/crew/create')} />
            </View>
          )}
        </View>

        {!userData ? (
          <NeedsProfile />
        ) : loading ? (
          <ActivityIndicator style={{ marginTop: Spacing.five }} />
        ) : (
          <FlatList
            data={crews}
            keyExtractor={(crew) => crew.id}
            contentContainerStyle={styles.list}
            ListEmptyComponent={
              <ThemedView type="backgroundElement" style={styles.empty}>
                <ThemedText>가입된 크루가 없습니다.</ThemedText>
                <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
                  검색을 통해 크루에 가입하거나 직접 만들어보세요!
                </ThemedText>
              </ThemedView>
            }
            renderItem={({ item: crew }) => {
              const pending = crew.leaderUid === user?.uid ? (crew.applicantUids ?? []).length : 0;
              return (
                <Link href={{ pathname: '/crew/[id]', params: { id: crew.id } }} asChild>
                  <Pressable style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
                    <CrewAvatar crew={crew} />
                    <View style={styles.rowMain}>
                      <ThemedText style={styles.crewName}>{crew.name}</ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">
                        {crew.region}
                      </ThemedText>
                      {pending > 0 && (
                        <ThemedText type="small" style={{ color: ORANGE }}>
                          가입 신청 {pending}건
                        </ThemedText>
                      )}
                    </View>
                    <View style={styles.count}>
                      <ThemedText style={styles.countValue}>{crew.memberUids.length}</ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">
                        멤버
                      </ThemedText>
                    </View>
                  </Pressable>
                </Link>
              );
            }}
          />
        )}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, flexDirection: 'row', justifyContent: 'center' },
  safeArea: { flex: 1, maxWidth: MaxContentWidth },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.three,
  },
  title: { fontSize: 36, lineHeight: 42, fontWeight: '900' },
  headerButtons: { flexDirection: 'row', gap: Spacing.two },
  list: { paddingHorizontal: Spacing.four, paddingBottom: BottomTabInset + Spacing.five, gap: Spacing.two },
  empty: { padding: Spacing.five, borderRadius: Spacing.four, alignItems: 'center', gap: Spacing.two },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.four,
    backgroundColor: '#ffffff0d',
  },
  rowMain: { flex: 1, gap: 2 },
  crewName: { fontSize: 18, fontWeight: '800' },
  count: { alignItems: 'center' },
  countValue: { fontSize: 20, fontWeight: '900' },
});
