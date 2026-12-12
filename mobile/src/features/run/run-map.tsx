import { useEffect, useRef } from 'react';
import { StyleSheet, useColorScheme, type StyleProp, type ViewStyle } from 'react-native';
import MapView, { Polyline } from 'react-native-maps';

import type { LatLngPoint } from './geo';

const ROUTE_COLOR = '#ff6600';
const CLOSE_ZOOM = { latitudeDelta: 0.005, longitudeDelta: 0.005 };

interface Props {
  route: LatLngPoint[];
  /** Map centre to follow; the whole route is fitted instead when omitted. */
  follow?: LatLngPoint | null;
  style?: StyleProp<ViewStyle>;
}

const toCoord = (p: LatLngPoint) => ({ latitude: p.lat, longitude: p.lng });

export function RunMap({ route, follow, style }: Props) {
  const scheme = useColorScheme();
  const mapRef = useRef<MapView>(null);
  const followLat = follow?.lat;
  const followLng = follow?.lng;

  useEffect(() => {
    if (followLat == null || followLng == null) return;
    mapRef.current?.animateToRegion(
      { latitude: followLat, longitude: followLng, ...CLOSE_ZOOM },
      500,
    );
  }, [followLat, followLng]);

  const fitRoute = () => {
    if (follow !== undefined || route.length < 2) return;
    mapRef.current?.fitToCoordinates(route.map(toCoord), {
      edgePadding: { top: 48, right: 48, bottom: 48, left: 48 },
      animated: false,
    });
  };

  const start = follow ?? route[0];
  return (
    <MapView
      ref={mapRef}
      style={[styles.map, style]}
      initialRegion={start ? { ...toCoord(start), ...CLOSE_ZOOM } : undefined}
      onMapReady={fitRoute}
      showsUserLocation={follow !== undefined}
      userInterfaceStyle={scheme === 'dark' ? 'dark' : 'light'}
      pitchEnabled={false}
      toolbarEnabled={false}>
      {route.length >= 2 && (
        <Polyline coordinates={route.map(toCoord)} strokeColor={ROUTE_COLOR} strokeWidth={5} />
      )}
    </MapView>
  );
}

const styles = StyleSheet.create({
  map: { flex: 1 },
});
