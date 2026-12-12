import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import type { Crew } from '@/types/models';

export const ORANGE = '#ff6600';
export const GREEN = '#22c55e';

/** Crew profile picture (URL or the web app's base64 data URL), or initials. */
export function CrewAvatar({ crew, size = 56 }: { crew: Pick<Crew, 'name' | 'profileImageUrl'>; size?: number }) {
  const style = { width: size, height: size, borderRadius: size * 0.3 };
  if (crew.profileImageUrl) {
    return <Image source={{ uri: crew.profileImageUrl }} style={[styles.avatar, style]} contentFit="cover" />;
  }
  return (
    <View style={[styles.avatar, styles.placeholder, style]}>
      <ThemedText style={{ fontSize: size * 0.4, lineHeight: size * 0.5, fontWeight: '900' }}>
        {crew.name.slice(0, 1).toUpperCase()}
      </ThemedText>
    </View>
  );
}

/** Round initial for a member. */
export function MemberBadge({ nickname, size = 40, running }: { nickname: string; size?: number; running?: boolean }) {
  return (
    <View
      style={[
        styles.member,
        { width: size, height: size, borderRadius: size / 2 },
        running && { borderColor: GREEN },
      ]}>
      <ThemedText style={{ fontWeight: '900', fontSize: size * 0.4, lineHeight: size * 0.5 }}>
        {(nickname || '?').slice(0, 1).toUpperCase()}
      </ThemedText>
    </View>
  );
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  style,
  children,
}: {
  label?: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' && { backgroundColor: ORANGE },
        variant === 'secondary' && styles.secondary,
        variant === 'danger' && styles.danger,
        variant === 'ghost' && styles.ghost,
        (pressed || disabled) && { opacity: 0.5 },
        style,
      ]}>
      {children ?? (
        <ThemedText
          style={[
            styles.buttonText,
            variant === 'secondary' && { color: ORANGE },
            variant === 'danger' && { color: '#ef4444' },
          ]}>
          {label}
        </ThemedText>
      )}
    </Pressable>
  );
}

/** Shown instead of crew features when the user has no users/{uid} profile yet. */
export function NeedsProfile() {
  return (
    <View style={styles.needsProfile}>
      <ThemedText type="subtitle">프로필이 필요합니다</ThemedText>
      <ThemedText themeColor="textSecondary" style={{ textAlign: 'center' }}>
        크루 기능은 닉네임이 있는 프로필로 사용할 수 있습니다. 온보딩 화면이 추가되면 바로 만들 수
        있습니다.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { borderWidth: 1, borderColor: '#ffffff1a' },
  placeholder: { backgroundColor: '#ffffff12', alignItems: 'center', justifyContent: 'center' },
  member: {
    backgroundColor: '#ffffff12',
    borderWidth: 2,
    borderColor: '#ffffff1a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: {
    minHeight: 52,
    paddingHorizontal: Spacing.four,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondary: { borderWidth: 2, borderColor: ORANGE },
  danger: { backgroundColor: '#ef44441a' },
  ghost: { backgroundColor: '#ffffff12' },
  buttonText: { color: '#ffffff', fontWeight: '800', fontSize: 16 },
  needsProfile: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.five,
  },
});
