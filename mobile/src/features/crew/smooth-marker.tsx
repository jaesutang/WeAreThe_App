import { useEffect, useRef, type ComponentType, type ReactNode } from 'react';
import { Easing } from 'react-native';
import { AnimatedRegion, MarkerAnimated, type MapMarkerProps } from 'react-native-maps';

import { distanceKm } from '@/features/run/geo';

/** Runners send their position every 5 s (run-service LIVE_UPDATE_INTERVAL_MS). */
const DEFAULT_INTERVAL_MS = 5000;
const MIN_INTERVAL_MS = 1000;
const MAX_INTERVAL_MS = 8000;
/** Further than this and the marker jumps instead of gliding (reconnect, GPS reset). */
const MAX_GLIDE_KM = 0.3;

// The library types MarkerAnimated as Animated.AnimatedComponent<typeof MapMarker>,
// which drops the marker's own props (children included), and its coordinate
// prop does not mention AnimatedRegion. Both work at runtime.
const AnimatedMarker = MarkerAnimated as unknown as ComponentType<
  Omit<MapMarkerProps, 'coordinate'> & { coordinate: AnimatedRegion }
>;

interface Props {
  latitude: number;
  longitude: number;
  onPress?: () => void;
  children: ReactNode;
}

/**
 * A map marker that glides in a straight line from its previous position to
 * each new one over the time between updates, instead of jumping every 5 s.
 * It trails the real position by about one update interval.
 */
export function SmoothMarker({ latitude, longitude, onPress, children }: Props) {
  const region = useRef(
    new AnimatedRegion({ latitude, longitude, latitudeDelta: 0, longitudeDelta: 0 }),
  ).current;
  const last = useRef({ latitude, longitude, at: Date.now() });

  useEffect(() => {
    const prev = last.current;
    if (prev.latitude === latitude && prev.longitude === longitude) return;

    const now = Date.now();
    const interval = now - prev.at;
    last.current = { latitude, longitude, at: now };
    const target = { latitude, longitude, latitudeDelta: 0, longitudeDelta: 0 };

    const jumped =
      distanceKm({ lat: prev.latitude, lng: prev.longitude }, { lat: latitude, lng: longitude }) > MAX_GLIDE_KM;
    region.stopAnimation(() => {});
    if (jumped) {
      region.setValue(target);
      return;
    }

    const duration = Math.min(
      MAX_INTERVAL_MS,
      Math.max(MIN_INTERVAL_MS, Number.isFinite(interval) ? interval : DEFAULT_INTERVAL_MS),
    );
    region
      .timing({ ...target, toValue: 0, duration, easing: Easing.linear, useNativeDriver: false })
      .start();
  }, [latitude, longitude, region]);

  return (
    <AnimatedMarker
      coordinate={region}
      anchor={{ x: 0.5, y: 1 }}
      onPress={onPress}>
      {children}
    </AnimatedMarker>
  );
}
