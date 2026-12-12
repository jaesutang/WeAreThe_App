import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';

export function Stat({ label, value, large }: { label: string; value: string; large?: boolean }) {
  return (
    <View style={styles.stat}>
      <ThemedText style={[styles.value, large && styles.large]}>{value}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  value: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  large: { fontSize: 56, lineHeight: 64 },
});
