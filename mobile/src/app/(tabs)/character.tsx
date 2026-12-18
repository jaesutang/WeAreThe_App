import { doc, updateDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { AVATAR_COLORS, DEFAULT_AVATAR_COLOR } from '@/constants/avatar-colors';
import { CharacterViewer } from '@/features/character/character-viewer';
import { useAuth } from '@/lib/auth';
import { db } from '@/lib/firebase';
import type { CharacterConfig } from '@/types/models';

const ORANGE = '#ff6600';

// Same options and stored values as the web app's character screen.
const PARTS: { id: keyof CharacterConfig; label: string; options: { value: string; label: string }[] }[] = [
  { id: 'gender', label: '성별', options: [{ value: 'male', label: '남성' }, { value: 'female', label: '여성' }, { value: 'other', label: '기타' }] },
  { id: 'hair', label: '헤어', options: [{ value: 'short', label: '짧은 머리' }, { value: 'long', label: '긴 머리' }, { value: 'ponytail', label: '포니테일' }] },
  { id: 'top', label: '상의', options: [{ value: 'tshirt', label: '티셔츠' }, { value: 'hoodie', label: '후드티' }, { value: 'shirt', label: '셔츠' }] },
  { id: 'bottom', label: '하의', options: [{ value: 'shorts', label: '반바지' }, { value: 'jeans', label: '청바지' }, { value: 'training', label: '트레이닝 복' }] },
  { id: 'socks', label: '양말', options: [{ value: 'ankle', label: '발목 양말' }, { value: 'long', label: '긴 양말' }, { value: 'striped', label: '줄무늬 양말' }] },
  { id: 'shoes', label: '신발', options: [{ value: 'sneakers', label: '운동화' }, { value: 'dress', label: '구두' }, { value: 'sandals', label: '샌들' }] },
];

const DEFAULT_CONFIG: CharacterConfig = {
  gender: 'male',
  hair: 'short',
  top: 'tshirt',
  bottom: 'shorts',
  socks: 'ankle',
  shoes: 'sneakers',
};

export default function CharacterScreen() {
  const { user, userData } = useAuth();
  const [config, setConfig] = useState<CharacterConfig>(DEFAULT_CONFIG);
  const [color, setColor] = useState(DEFAULT_AVATAR_COLOR);
  const [initialized, setInitialized] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialized || !userData) return;
    setConfig({ ...DEFAULT_CONFIG, ...pickConfig(userData.character_config) });
    setColor(userData.avatar_color ?? DEFAULT_AVATAR_COLOR);
    setInitialized(true);
  }, [userData, initialized]);

  const save = async () => {
    if (!user) return;
    if (!userData) {
      Alert.alert('프로필이 필요합니다', '프로필을 만든 뒤에 캐릭터를 저장할 수 있습니다.');
      return;
    }
    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), { character_config: config, avatar_color: color });
      Alert.alert('저장 완료', '캐릭터 커스텀이 저장되었습니다!');
    } catch (error) {
      console.error('Failed to save character', error);
      Alert.alert('저장 실패', '저장 중 오류가 발생했습니다.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <View style={styles.viewerArea}>
        <CharacterViewer interactive tint={color} style={styles.viewer} />
        <SafeAreaView edges={['top']} style={styles.title} pointerEvents="none">
          <ThemedText style={styles.titleText}>Character</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            나만의 캐릭터를 꾸며보세요
          </ThemedText>
        </SafeAreaView>
      </View>

      <ScrollView contentContainerStyle={styles.options}>
        {PARTS.map((part) => (
          <View key={part.id} style={styles.part}>
            <ThemedText type="small" themeColor="textSecondary">
              {part.label}
            </ThemedText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              {part.options.map((option) => {
                const selected = config[part.id] === option.value;
                return (
                  <Pressable
                    key={option.value}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => setConfig({ ...config, [part.id]: option.value })}
                    style={[styles.chip, selected && styles.chipSelected]}>
                    <ThemedText style={[styles.chipText, selected && styles.chipTextSelected]}>
                      {option.label}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        ))}

        <View style={styles.part}>
          <ThemedText type="small" themeColor="textSecondary">
            러너 컬러 (지도에 표시됩니다)
          </ThemedText>
          <View style={styles.swatches}>
            {AVATAR_COLORS.map((option) => {
              const selected = color === option.value;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="button"
                  accessibilityLabel={option.label}
                  accessibilityState={{ selected }}
                  onPress={() => setColor(option.value)}
                  style={[styles.swatch, { backgroundColor: option.value }, selected && styles.swatchSelected]}
                />
              );
            })}
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          disabled={saving}
          onPress={save}
          style={({ pressed }) => [styles.save, (pressed || saving) && { opacity: 0.7 }]}>
          {saving ? <ActivityIndicator color="#111" /> : <ThemedText style={styles.saveText}>적용하기</ThemedText>}
        </Pressable>
      </ScrollView>
    </ThemedView>
  );
}

/** Keeps only known keys; older web versions stored extra ones (shape, avatarShape). */
function pickConfig(stored: unknown): Partial<CharacterConfig> {
  if (!stored || typeof stored !== 'object') return {};
  const result: Partial<CharacterConfig> = {};
  for (const part of PARTS) {
    const value = (stored as Record<string, unknown>)[part.id];
    if (typeof value === 'string' && part.options.some((o) => o.value === value)) {
      (result as Record<string, string>)[part.id] = value;
    }
  }
  return result;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  viewerArea: {
    height: '45%',
    backgroundColor: '#262626',
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    overflow: 'hidden',
  },
  viewer: { flex: 1 },
  title: { position: 'absolute', left: Spacing.four, right: Spacing.four, top: Spacing.three },
  titleText: { fontSize: 30, lineHeight: 36, fontWeight: '900' },
  options: {
    padding: Spacing.four,
    paddingBottom: BottomTabInset + Spacing.five,
    gap: Spacing.four,
  },
  part: { gap: Spacing.two },
  chips: { gap: Spacing.two },
  swatches: { flexDirection: 'row', gap: Spacing.three, paddingVertical: Spacing.one },
  swatch: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: 'transparent' },
  swatchSelected: { borderColor: '#ffffff' },
  chip: {
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two + 2,
    borderRadius: 16,
    backgroundColor: '#ffffff0d',
    borderWidth: 1,
    borderColor: '#ffffff1a',
  },
  chipSelected: { backgroundColor: ORANGE, borderColor: ORANGE },
  chipText: { fontWeight: '700', color: '#ffffffb3' },
  chipTextSelected: { color: '#ffffff' },
  save: {
    height: 60,
    borderRadius: 28,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.two,
  },
  saveText: { color: '#111111', fontSize: 18, fontWeight: '900' },
});
