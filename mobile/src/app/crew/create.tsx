import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { createCrew, CrewError } from '@/features/crew/crew-service';
import { Button, ORANGE } from '@/features/crew/crew-ui';
import { PROVINCES, REGIONS } from '@/features/crew/regions';
import { useAuth } from '@/lib/auth';

export default function CreateCrewScreen() {
  const { userData } = useAuth();
  const [name, setName] = useState('');
  const [province, setProvince] = useState(PROVINCES[0]);
  const [city, setCity] = useState(REGIONS[PROVINCES[0]][0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!userData) return;
    setBusy(true);
    setError(null);
    try {
      const crewId = await createCrew(userData, name, province, city);
      router.replace({ pathname: '/crew/[id]', params: { id: crewId } });
    } catch (e) {
      if (e instanceof CrewError) setError(e.message);
      else {
        console.error('Failed to create crew', e);
        Alert.alert('크루 생성 실패', '크루를 만들지 못했습니다. 다시 시도해 주세요.');
      }
      setBusy(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['bottom']} style={styles.container}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.field}>
            <ThemedText type="small" themeColor="textSecondary">
              크루 이름
            </ThemedText>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="예: 서울 러너스"
              placeholderTextColor="#ffffff55"
              style={styles.input}
              maxLength={30}
              autoFocus
            />
          </View>

          <View style={styles.field}>
            <ThemedText type="small" themeColor="textSecondary">
              시/도
            </ThemedText>
            <ChipRow
              options={PROVINCES}
              value={province}
              onChange={(p) => {
                setProvince(p);
                setCity(REGIONS[p][0]);
              }}
            />
          </View>

          <View style={styles.field}>
            <ThemedText type="small" themeColor="textSecondary">
              시/군/구
            </ThemedText>
            <ChipRow options={REGIONS[province]} value={city} onChange={setCity} />
          </View>

          {error && <ThemedText style={styles.error}>{error}</ThemedText>}

          <Button label={busy ? '만드는 중…' : '크루 만들기'} onPress={submit} disabled={busy || !name.trim()} />
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

function ChipRow({ options, value, onChange }: { options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
      {options.map((option) => {
        const selected = option === value;
        return (
          <Pressable
            key={option}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(option)}
            style={[styles.chip, selected && styles.chipSelected]}>
            <ThemedText style={[styles.chipText, selected && { color: '#fff' }]}>{option}</ThemedText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: Spacing.four, gap: Spacing.four },
  field: { gap: Spacing.two },
  input: {
    height: 52,
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.three,
    backgroundColor: '#ffffff12',
    color: '#ffffff',
    fontSize: 16,
  },
  chips: { gap: Spacing.two },
  chip: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 14,
    backgroundColor: '#ffffff0d',
    borderWidth: 1,
    borderColor: '#ffffff1a',
  },
  chipSelected: { backgroundColor: ORANGE, borderColor: ORANGE },
  chipText: { fontWeight: '700', color: '#ffffffb3' },
  error: { color: '#ef4444' },
});
