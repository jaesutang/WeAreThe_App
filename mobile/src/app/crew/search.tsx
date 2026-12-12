import { collection, getDocs, limit, query } from 'firebase/firestore';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { applyToCrew } from '@/features/crew/crew-service';
import { Button, CrewAvatar } from '@/features/crew/crew-ui';
import { useAuth } from '@/lib/auth';
import { db } from '@/lib/firebase';
import type { Crew } from '@/types/models';

export default function SearchCrewScreen() {
  const { userData } = useAuth();
  const [crews, setCrews] = useState<Crew[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [applying, setApplying] = useState<string | null>(null);

  const load = () =>
    // Same as the web app: the first 50 crews, filtered on the device.
    getDocs(query(collection(db, 'crews'), limit(50)))
      .then((snap) => setCrews(snap.docs.map((d) => ({ ...(d.data() as Omit<Crew, 'id'>), id: d.id }))))
      .catch((error) => {
        console.error('Failed to load crews', error);
        Alert.alert('오류', '크루 목록을 불러오지 못했습니다.');
      })
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return crews;
    return crews.filter((c) => c.name.toLowerCase().includes(q) || c.region.toLowerCase().includes(q));
  }, [crews, search]);

  const apply = async (crew: Crew) => {
    if (!userData) return;
    setApplying(crew.id);
    try {
      await applyToCrew(userData, crew);
      setCrews((prev) =>
        prev.map((c) =>
          c.id === crew.id ? { ...c, applicantUids: [...(c.applicantUids ?? []), userData.uid] } : c,
        ),
      );
      Alert.alert('가입 신청 완료', '크루장의 수락을 기다려주세요.');
    } catch (error) {
      console.error('Failed to apply', error);
      Alert.alert('오류', '가입 신청에 실패했습니다.');
    } finally {
      setApplying(null);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['bottom']} style={styles.container}>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="이름 또는 지역으로 검색"
          placeholderTextColor="#ffffff55"
          style={styles.input}
          autoCorrect={false}
        />
        {loading ? (
          <ActivityIndicator style={{ marginTop: Spacing.five }} />
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(c) => c.id}
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <ThemedText themeColor="textSecondary" style={{ textAlign: 'center' }}>
                검색 결과가 없습니다.
              </ThemedText>
            }
            renderItem={({ item: crew }) => {
              const uid = userData?.uid ?? '';
              const member = crew.memberUids.includes(uid);
              const applied = (crew.applicantUids ?? []).includes(uid);
              return (
                <View style={styles.row}>
                  <CrewAvatar crew={crew} size={48} />
                  <View style={styles.rowMain}>
                    <ThemedText style={styles.name}>{crew.name}</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {crew.region} · 멤버 {crew.memberUids.length}
                    </ThemedText>
                  </View>
                  <Button
                    variant={member || applied ? 'ghost' : 'primary'}
                    label={member ? '가입됨' : applied ? '신청 중' : '가입 신청'}
                    disabled={member || applied || applying === crew.id}
                    onPress={() => apply(crew)}
                    style={styles.applyButton}
                  />
                </View>
              );
            }}
          />
        )}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  input: {
    height: 48,
    margin: Spacing.four,
    marginBottom: Spacing.two,
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.three,
    backgroundColor: '#ffffff12',
    color: '#ffffff',
    fontSize: 16,
  },
  list: { paddingHorizontal: Spacing.four, paddingBottom: Spacing.five, gap: Spacing.two },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.four,
    backgroundColor: '#ffffff0d',
  },
  rowMain: { flex: 1, gap: 2 },
  name: { fontWeight: '800', fontSize: 16 },
  applyButton: { minHeight: 40, paddingHorizontal: Spacing.three },
});
