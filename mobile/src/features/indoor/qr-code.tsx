import { create } from 'qrcode';
import { useMemo } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

interface Props {
  value: string;
  /** Maximum width and height in points, including the quiet zone. */
  size: number;
  style?: StyleProp<ViewStyle>;
}

/** Quiet-zone width in modules. Scanners need a light border around the code. */
const MARGIN = 4;

/**
 * Draws a QR code with plain Views, so it works in Expo Go without
 * react-native-svg. Runs of dark modules on a row become one View.
 */
export function QrCode({ value, size, style }: Props) {
  const rows = useMemo(() => {
    const { modules } = create(value, { errorCorrectionLevel: 'M' });
    const n = modules.size;
    const result: { start: number; length: number }[][] = [];
    for (let y = 0; y < n; y++) {
      const runs: { start: number; length: number }[] = [];
      let x = 0;
      while (x < n) {
        if (!modules.get(y, x)) {
          x++;
          continue;
        }
        const start = x;
        while (x < n && modules.get(y, x)) x++;
        runs.push({ start, length: x - start });
      }
      result.push(runs);
    }
    return result;
  }, [value]);

  // Whole-point cells keep neighbouring rows from showing hairline gaps.
  const cell = Math.max(1, Math.floor(size / (rows.length + MARGIN * 2)));
  const side = cell * (rows.length + MARGIN * 2);

  return (
    <View style={[{ width: side, height: side, backgroundColor: '#ffffff' }, style]}>
      {rows.map((runs, y) =>
        runs.map((run) => (
          <View
            key={`${y}-${run.start}`}
            style={[
              styles.dark,
              {
                top: (y + MARGIN) * cell,
                left: (run.start + MARGIN) * cell,
                width: run.length * cell,
                height: cell,
              },
            ]}
          />
        )),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  dark: { position: 'absolute', backgroundColor: '#000000' },
});
