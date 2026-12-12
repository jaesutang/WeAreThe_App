import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { authErrorMessage, useAuth } from '@/lib/auth';
import { isGoogleSignInAvailable } from '@/lib/google-sign-in';

type Mode = 'signIn' | 'signUp';

export default function LoginScreen() {
  const theme = useTheme();
  const { signInWithEmail, signUpWithEmail, signInWithGoogle, sendPasswordReset } = useAuth();
  const [mode, setMode] = useState<Mode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // On success the auth state changes and the root layout leaves this screen.
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const submitEmail = () =>
    run(() =>
      mode === 'signIn' ? signInWithEmail(email, password) : signUpWithEmail(email, password),
    );

  const resetPassword = () => {
    if (!email.trim()) {
      setError('비밀번호를 재설정할 이메일을 먼저 입력해 주세요.');
      return;
    }
    run(async () => {
      await sendPasswordReset(email);
      Alert.alert(
        '메일을 보냈습니다',
        `${email.trim()}로 비밀번호 재설정 링크를 보냈습니다. Google로 가입한 계정도 이 방법으로 비밀번호를 만들 수 있습니다.`,
      );
    });
  };

  const inputStyle = [
    styles.input,
    { color: theme.text, backgroundColor: theme.backgroundElement },
  ];

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.form}>
          <View style={styles.header}>
            <ThemedText type="title">WeAreThe</ThemedText>
            <ThemedText themeColor="textSecondary">
              기록을 남기고, 성장하고, 크루원들과 연결되세요.
            </ThemedText>
          </View>

          {isGoogleSignInAvailable && (
            <>
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={() => run(signInWithGoogle)}
                style={({ pressed }) => [
                  styles.button,
                  styles.googleButton,
                  pressed && styles.pressed,
                ]}>
                <ThemedText style={styles.googleButtonText}>Google로 계속하기</ThemedText>
              </Pressable>
              <ThemedText type="small" themeColor="textSecondary" style={styles.divider}>
                또는 이메일로
              </ThemedText>
            </>
          )}

          <TextInput
            style={inputStyle}
            placeholder="이메일"
            placeholderTextColor={theme.textSecondary}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            value={email}
            onChangeText={setEmail}
            editable={!busy}
          />
          <TextInput
            style={inputStyle}
            placeholder="비밀번호 (6자 이상)"
            placeholderTextColor={theme.textSecondary}
            secureTextEntry
            autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
            textContentType={mode === 'signIn' ? 'password' : 'newPassword'}
            value={password}
            onChangeText={setPassword}
            onSubmitEditing={submitEmail}
            editable={!busy}
          />

          {error && <ThemedText style={styles.error}>{error}</ThemedText>}

          <Pressable
            accessibilityRole="button"
            disabled={busy || !email || !password}
            onPress={submitEmail}
            style={({ pressed }) => [
              styles.button,
              { backgroundColor: theme.text },
              (busy || !email || !password) && styles.disabled,
              pressed && styles.pressed,
            ]}>
            {busy ? (
              <ActivityIndicator color={theme.background} />
            ) : (
              <ThemedText style={[styles.buttonText, { color: theme.background }]}>
                {mode === 'signIn' ? '로그인' : '회원가입'}
              </ThemedText>
            )}
          </Pressable>

          {mode === 'signIn' && (
            <Pressable accessibilityRole="button" disabled={busy} onPress={resetPassword}>
              <ThemedText type="small" themeColor="textSecondary" style={styles.switchMode}>
                비밀번호를 잊으셨나요?
              </ThemedText>
            </Pressable>
          )}

          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => {
              setMode(mode === 'signIn' ? 'signUp' : 'signIn');
              setError(null);
            }}>
            <ThemedText type="small" themeColor="textSecondary" style={styles.switchMode}>
              {mode === 'signIn' ? '계정이 없나요? 회원가입' : '이미 계정이 있나요? 로그인'}
            </ThemedText>
          </Pressable>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, paddingHorizontal: Spacing.four },
  form: { flex: 1, justifyContent: 'center', gap: Spacing.three },
  header: { gap: Spacing.two, marginBottom: Spacing.four },
  input: {
    height: 52,
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.three,
    fontSize: 16,
  },
  button: {
    height: 52,
    borderRadius: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleButton: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#dadce0',
  },
  googleButtonText: { color: '#1f1f1f', fontWeight: '600' },
  buttonText: { fontWeight: '600' },
  divider: { textAlign: 'center' },
  error: { color: '#e5484d' },
  switchMode: { textAlign: 'center', paddingVertical: Spacing.two },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.7 },
});
