import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth';

// Placeholder home until the dashboard is ported from web/src/App.tsx.
export default function HomeScreen() {
  const theme = useTheme();
  const { user, userData, signOut } = useAuth();

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.content}>
          <ThemedText type="title">
            {userData ? `${userData.nickname}님` : '환영합니다'}
          </ThemedText>
          <ThemedText themeColor="textSecondary">{user?.email}</ThemedText>

          {userData ? (
            <ThemedView type="backgroundElement" style={styles.card}>
              <ThemedText>실외 누적: {(userData.total_outdoor_dist ?? 0).toFixed(2)} km</ThemedText>
              <ThemedText>실내 누적: {(userData.total_indoor_dist ?? 0).toFixed(2)} km</ThemedText>
            </ThemedView>
          ) : (
            <ThemedText themeColor="textSecondary">
              아직 프로필이 없습니다. 온보딩 화면은 다음 단계에서 추가합니다.
            </ThemedText>
          )}
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={signOut}
          style={({ pressed }) => [
            styles.button,
            { backgroundColor: theme.backgroundElement },
            pressed && { opacity: 0.7 },
          ]}>
          <ThemedText>로그아웃</ThemedText>
        </Pressable>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, flexDirection: 'row', justifyContent: 'center' },
  safeArea: {
    flex: 1,
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.four,
    paddingBottom: BottomTabInset + Spacing.three,
  },
  content: { flex: 1, justifyContent: 'center', gap: Spacing.three },
  card: { gap: Spacing.two, padding: Spacing.four, borderRadius: Spacing.four },
  button: {
    height: 52,
    borderRadius: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
