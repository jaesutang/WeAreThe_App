import Constants, { ExecutionEnvironment } from 'expo-constants';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';

import { runStore } from './run-store';
import type { LocationSample } from './tracker';

/**
 * Feeds GPS readings into runStore.
 *
 * In a development or store build we use a background location task, so the
 * run keeps recording with the screen off or another app open. Expo Go cannot
 * run background location on iOS, so there we fall back to a foreground watch
 * and keep the screen awake.
 */

export const RUN_LOCATION_TASK = 'wearethe-run-location';
const KEEP_AWAKE_TAG = 'wearethe-run';

const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

function toSample(location: Location.LocationObject): LocationSample {
  return {
    lat: location.coords.latitude,
    lng: location.coords.longitude,
    timestamp: location.timestamp,
    accuracy: location.coords.accuracy,
    speed: location.coords.speed,
  };
}

// Must be defined at module scope, before the app renders: when iOS relaunches
// the app in the background to deliver locations, this is what receives them.
// Imported from the root layout for that reason.
TaskManager.defineTask<{ locations: Location.LocationObject[] }>(
  RUN_LOCATION_TASK,
  async ({ data, error }) => {
    if (error) {
      console.warn('Background location error', error.message);
      return;
    }
    runStore.addSamples((data?.locations ?? []).map(toSample));
  },
);

export type TrackingMode = 'background' | 'foreground';

export class LocationPermissionError extends Error {}

let foregroundWatch: Location.LocationSubscription | null = null;

const trackingOptions = {
  accuracy: Location.Accuracy.BestForNavigation,
  timeInterval: 1000,
  distanceInterval: 0,
} satisfies Location.LocationOptions;

/** Asks for permission and returns the current position (for the map). */
export async function prepareLocation(): Promise<Location.LocationObject> {
  const foreground = await Location.requestForegroundPermissionsAsync();
  if (foreground.status !== 'granted') {
    throw new LocationPermissionError(
      '런닝을 기록하려면 위치 권한이 필요합니다. 설정에서 위치 권한을 허용해 주세요.',
    );
  }
  return Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
}

export async function startTracking(): Promise<TrackingMode> {
  if (!isExpoGo) {
    // "Always" lets iOS deliver locations while the app is in the background.
    // If the user declines, we still record while the app is open.
    const background = await Location.requestBackgroundPermissionsAsync().catch(() => null);
    if (background?.status === 'granted') {
      await Location.startLocationUpdatesAsync(RUN_LOCATION_TASK, {
        ...trackingOptions,
        activityType: Location.ActivityType.Fitness,
        pausesUpdatesAutomatically: false,
        showsBackgroundLocationIndicator: true,
        foregroundService: {
          notificationTitle: 'WeAreThe 런닝 기록 중',
          notificationBody: '화면을 꺼도 계속 기록합니다.',
          killServiceOnDestroy: false,
        },
      });
      return 'background';
    }
  }

  foregroundWatch = await Location.watchPositionAsync(trackingOptions, (location) =>
    runStore.addSamples([toSample(location)]),
  );
  if (Platform.OS !== 'web') await activateKeepAwakeAsync(KEEP_AWAKE_TAG);
  return 'foreground';
}

export async function stopTracking() {
  foregroundWatch?.remove();
  foregroundWatch = null;
  deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
  if (await Location.hasStartedLocationUpdatesAsync(RUN_LOCATION_TASK).catch(() => false)) {
    await Location.stopLocationUpdatesAsync(RUN_LOCATION_TASK);
  }
}
