import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { leaveBlockedReason, leaveCrew } from '@/features/crew/crew-service';
import { Button, CrewAvatar } from '@/features/crew/crew-ui';
import { useCrew } from '@/features/crew/use-crews';
import { useAuth } from '@/lib/auth';

export default function CrewSettingsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { crew } = useCrew(id);
  const [busy, setBusy] = useState(false);

  if (!crew || !user) return <ThemedView style={styles.container} />;

  const lastMemberLeader = crew.leaderUid === user.uid && crew.memberUids.length === 1;

  const leave = () => {
    const blocked = leaveBlockedReason(user.uid, crew);
    if (blocked) {
      Alert.alert('탈퇴할 수 없습니다', blocked);
      return;
    }
    Alert.alert(
      lastMemberLeader ? '크루를 삭제할까요?' : '크루를 탈퇴할까요?',
      lastMemberLeader ? '크루에 남은 멤버가 없어 탈퇴하면 크루가 즉시 삭제됩니다.' : undefined,
      [
        { text: '취소', style: 'cancel' },
        {
          text: lastMemberLeader ? '삭제' : '탈퇴',
          style: 'destructive',
          onPress: async () => {
            setBusy(true);
            try {
              await leaveCrew(user.uid, crew);
              router.dismissTo('/crew');
            } catch (error) {
              console.error('Failed to leave crew', error);
              Alert.alert('오류', '탈퇴 중 오류가 발생했습니다.');
              setBusy(false);
            }
          },
        },
      ],
    );
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['bottom']} style={styles.content}>
        <View style={styles.crew}>
          <CrewAvatar crew={crew} size={72} />
          <ThemedText type="subtitle">{crew.name}</ThemedText>
          <ThemedText themeColor="textSecondary">{crew.region}</ThemedText>
        </View>

        <View style={{ flex: 1 }} />

        <Button
          variant="danger"
          label={lastMemberLeader ? '크루 삭제' : '크루 탈퇴'}
          disabled={busy}
          onPress={leave}
        />
        <ThemedText type="small" themeColor="textSecondary" style={styles.hint}>
          {lastMemberLeader ? '마지막 멤버입니다. 탈퇴 시 크루가 삭제됩니다.' : '이 크루에서 나갑니다.'}
        </ThemedText>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, padding: Spacing.four, gap: Spacing.three },
  crew: { alignItems: 'center', gap: Spacing.two, marginTop: Spacing.four },
  hint: { textAlign: 'center' },
});
