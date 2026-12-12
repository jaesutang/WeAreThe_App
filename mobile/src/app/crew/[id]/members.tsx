import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { removeMember, respondToApplicant } from '@/features/crew/crew-service';
import { Button, MemberBadge, ORANGE } from '@/features/crew/crew-ui';
import { isRunningNow, useCrew, useCrewMembers, useUsers } from '@/features/crew/use-crews';
import { useAuth } from '@/lib/auth';
import type { UserData } from '@/types/models';

export default function CrewMembersScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, userData } = useAuth();
  const { crew } = useCrew(id);
  const members = useCrewMembers(id);
  const applicants = useUsers(crew?.applicantUids ?? []);
  const [busy, setBusy] = useState<string | null>(null);

  if (!crew) return <ThemedView style={styles.container} />;
  const isLeader = crew.leaderUid === user?.uid;

  const respond = async (applicant: UserData, accept: boolean) => {
    if (!user) return;
    setBusy(applicant.uid);
    try {
      await respondToApplicant(user.uid, crew, applicant.uid, accept);
    } catch (error) {
      console.error('Failed to respond to applicant', error);
      Alert.alert('오류', '처리에 실패했습니다.');
    } finally {
      setBusy(null);
    }
  };

  const confirmRemove = (member: UserData) =>
    Alert.alert(`${member.nickname} 멤버를 내보낼까요?`, undefined, [
      { text: '취소', style: 'cancel' },
      {
        text: '내보내기',
        style: 'destructive',
        onPress: async () => {
          if (!userData) return;
          setBusy(member.uid);
          try {
            await removeMember(userData, crew, member.uid);
          } catch (error) {
            console.error('Failed to remove member', error);
            Alert.alert('오류', '멤버를 내보내지 못했습니다.');
          } finally {
            setBusy(null);
          }
        },
      },
    ]);

  // Leader first, then alphabetical.
  const sorted = [...members].sort((a, b) =>
    a.uid === crew.leaderUid ? -1 : b.uid === crew.leaderUid ? 1 : a.nickname.localeCompare(b.nickname),
  );

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['bottom']} style={styles.container}>
        <ScrollView contentContainerStyle={styles.content}>
          {isLeader && applicants.length > 0 && (
            <View style={styles.section}>
              <ThemedText type="small" style={{ color: ORANGE }}>
                가입 신청 {applicants.length}
              </ThemedText>
              {applicants.map((a) => (
                <View key={a.uid} style={styles.row}>
                  <MemberBadge nickname={a.nickname} />
                  <ThemedText style={styles.name}>{a.nickname}</ThemedText>
                  <Button
                    variant="ghost"
                    label="거절"
                    disabled={busy === a.uid}
                    onPress={() => respond(a, false)}
                    style={styles.smallButton}
                  />
                  <Button
                    label="수락"
                    disabled={busy === a.uid}
                    onPress={() => respond(a, true)}
                    style={styles.smallButton}
                  />
                </View>
              ))}
            </View>
          )}

          <View style={styles.section}>
            <ThemedText type="small" themeColor="textSecondary">
              멤버 {members.length}
            </ThemedText>
            {sorted.map((m) => (
              <View key={m.uid} style={styles.row}>
                <MemberBadge nickname={m.nickname} running={isRunningNow(m)} />
                <View style={styles.main}>
                  <ThemedText style={styles.name}>
                    {m.nickname}
                    {m.uid === user?.uid ? ' (나)' : ''}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {m.uid === crew.leaderUid ? '크루장' : isRunningNow(m) ? '달리는 중' : '멤버'}
                  </ThemedText>
                </View>
                {isLeader && m.uid !== user?.uid && (
                  <Button
                    variant="danger"
                    label="내보내기"
                    disabled={busy === m.uid}
                    onPress={() => confirmRemove(m)}
                    style={styles.smallButton}
                  />
                )}
              </View>
            ))}
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: Spacing.four, gap: Spacing.five },
  section: { gap: Spacing.two },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.four,
    backgroundColor: '#ffffff0d',
  },
  main: { flex: 1, gap: 2 },
  name: { flex: 1, fontWeight: '800' },
  smallButton: { minHeight: 36, paddingHorizontal: Spacing.three },
});
