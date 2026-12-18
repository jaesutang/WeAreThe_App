import * as Location from 'expo-location';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import MapView from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { Button, CrewAvatar, GREEN, MemberBadge, ORANGE } from '@/features/crew/crew-ui';
import { SmoothMarker } from '@/features/crew/smooth-marker';
import { isRunningNow, useCrew, useCrewMembers } from '@/features/crew/use-crews';
import { ZERO_PACE } from '@/features/run/geo';
import { useAuth } from '@/lib/auth';
import type { UserData } from '@/types/models';

const SEOUL = { latitude: 37.5665, longitude: 126.978 };
const CITY_ZOOM = { latitudeDelta: 0.03, longitudeDelta: 0.03 };
const STREET_ZOOM = { latitudeDelta: 0.004, longitudeDelta: 0.004 };

type RunningMember = UserData & { lastLocation: [number, number] };

/**
 * Crew home: a live map of crew members who are running right now (from their
 * users/{uid} lastLocation, as in the web app), the member strip, and links
 * to members, records and settings.
 */
export default function CrewDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { crew, loading } = useCrew(id);
  const members = useCrewMembers(id);
  const mapRef = useRef<MapView>(null);
  const [myPosition, setMyPosition] = useState<{ latitude: number; longitude: number } | null>(null);
  const fitted = useRef(false);

  useEffect(() => {
    Location.getForegroundPermissionsAsync()
      .then((p) => (p.granted ? Location.getLastKnownPositionAsync() : null))
      .then((pos) => {
        if (pos) setMyPosition({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
      })
      .catch(() => {});
  }, []);

  const running = useMemo(
    () =>
      members.filter(
        (m): m is RunningMember =>
          m.uid !== user?.uid && isRunningNow(m) && Array.isArray(m.lastLocation) && m.lastLocation.length === 2,
      ),
    [members, user?.uid],
  );

  // Fit the map to running members once they first appear.
  useEffect(() => {
    if (fitted.current || running.length === 0) return;
    fitted.current = true;
    mapRef.current?.fitToCoordinates(
      running.map((m) => ({ latitude: m.lastLocation[0], longitude: m.lastLocation[1] })),
      { edgePadding: { top: 200, right: 60, bottom: 260, left: 60 }, animated: true },
    );
  }, [running]);

  const focus = (latitude: number, longitude: number) =>
    mapRef.current?.animateToRegion({ latitude, longitude, ...STREET_ZOOM }, 600);

  if (loading) {
    return (
      <ThemedView style={styles.centered}>
        <ActivityIndicator />
      </ThemedView>
    );
  }
  if (!crew) {
    return (
      <ThemedView style={styles.centered}>
        <Stack.Screen options={{ title: '' }} />
        <ThemedText themeColor="textSecondary">크루를 찾을 수 없습니다.</ThemedText>
      </ThemedView>
    );
  }

  const isLeader = crew.leaderUid === user?.uid;
  const pending = isLeader ? (crew.applicantUids ?? []).length : 0;
  const start = myPosition ?? SEOUL;

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={{ ...start, ...CITY_ZOOM }}
        showsUserLocation
        userInterfaceStyle="dark"
        pitchEnabled={false}
        toolbarEnabled={false}>
        {running.map((m) => (
          <SmoothMarker
            key={m.uid}
            latitude={m.lastLocation[0]}
            longitude={m.lastLocation[1]}
            onPress={() => focus(m.lastLocation[0], m.lastLocation[1])}>
            <View style={[styles.bubble, { backgroundColor: m.avatar_color ?? ORANGE }]}>
              <ThemedText style={styles.bubbleName}>{m.nickname}</ThemedText>
              {m.currentPace && m.currentPace !== ZERO_PACE ? (
                <ThemedText style={styles.bubblePace}>{m.currentPace}/km</ThemedText>
              ) : null}
            </View>
          </SmoothMarker>
        ))}
      </MapView>

      <SafeAreaView edges={['top']} style={styles.top} pointerEvents="box-none">
        <View style={styles.headerRow}>
          <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.iconButton}>
            <ThemedText style={styles.iconText}>‹</ThemedText>
          </Pressable>
          <CrewAvatar crew={crew} size={44} />
          <View style={styles.headerText}>
            <ThemedText style={styles.crewName} numberOfLines={1}>
              {crew.name}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {crew.region} · 달리는 중 {running.length}명
            </ThemedText>
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.memberStrip}>
          {members.map((m) => {
            const on = isRunningNow(m);
            return (
              <Pressable
                key={m.uid}
                accessibilityRole="button"
                onPress={() => {
                  if (on && m.lastLocation) focus(m.lastLocation[0], m.lastLocation[1]);
                }}
                style={styles.memberChip}>
                <View style={[styles.dot, { backgroundColor: on ? GREEN : '#525252' }]} />
                <ThemedText type="small" numberOfLines={1} style={styles.memberName}>
                  {m.nickname}
                </ThemedText>
              </Pressable>
            );
          })}
        </ScrollView>
      </SafeAreaView>

      <SafeAreaView edges={['bottom']} style={styles.bottom}>
        {running.length === 0 && (
          <ThemedView type="backgroundElement" style={styles.notice}>
            <ThemedText type="small" themeColor="textSecondary">
              지금 달리는 크루원이 없습니다. 크루원이 위치를 공유하며 달리면 지도에 표시됩니다.
            </ThemedText>
          </ThemedView>
        )}
        <View style={styles.actions}>
          <Button
            variant="ghost"
            onPress={() => router.push({ pathname: '/crew/[id]/members', params: { id: crew.id } })}
            style={styles.action}>
            <View style={styles.actionInner}>
              <MemberBadge nickname={String(crew.memberUids.length)} size={28} />
              <ThemedText style={styles.actionText}>멤버{pending > 0 ? ` · 신청 ${pending}` : ''}</ThemedText>
            </View>
          </Button>
          <Button
            variant="ghost"
            label="크루 기록"
            onPress={() => router.push({ pathname: '/crew/[id]/records', params: { id: crew.id } })}
            style={styles.action}
          />
          <Button
            variant="ghost"
            label="설정"
            onPress={() => router.push({ pathname: '/crew/[id]/settings', params: { id: crew.id } })}
            style={styles.action}
          />
        </View>
        <Button label="런닝 시작" onPress={() => router.push({ pathname: '/running/active', params: { shared: crew.id } })} />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  top: { position: 'absolute', top: 0, left: 0, right: 0, gap: Spacing.two },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    marginHorizontal: Spacing.three,
    marginTop: Spacing.two,
    padding: Spacing.two,
    borderRadius: Spacing.four,
    backgroundColor: '#000000cc',
  },
  iconButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  iconText: { fontSize: 32, lineHeight: 36, fontWeight: '300' },
  headerText: { flex: 1 },
  crewName: { fontSize: 18, fontWeight: '900' },
  memberStrip: { paddingHorizontal: Spacing.three, gap: Spacing.two },
  memberChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 20,
    backgroundColor: '#000000cc',
    maxWidth: 140,
  },
  memberName: { fontWeight: '700' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  bubble: {
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: ORANGE,
  },
  bubbleName: { color: '#fff', fontWeight: '900', fontSize: 13, lineHeight: 16 },
  bubblePace: { color: '#fff', fontWeight: '700', fontSize: 11, lineHeight: 14 },
  bottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.two,
    gap: Spacing.two,
  },
  notice: { padding: Spacing.three, borderRadius: Spacing.three },
  actions: { flexDirection: 'row', gap: Spacing.two },
  action: { flex: 1, paddingHorizontal: Spacing.two, backgroundColor: '#000000cc' },
  actionInner: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actionText: { fontWeight: '800', fontSize: 14 },
});
