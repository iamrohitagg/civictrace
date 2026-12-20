import { useEffect, useMemo, useRef } from 'react';
import {
  Map,
  Camera,
  Layer,
  GeoJSONSource,
  UserLocation,
  type CameraRef,
  type GeoJSONSourceRef,
} from '@maplibre/maplibre-react-native';
import type { MapProps } from './mapTypes';
export default function CivicMap({
  issues,
  center,
  showUser,
  onBounds,
  onSelect,
}: MapProps) {
  const camera = useRef<CameraRef>(null),
    source = useRef<GeoJSONSourceRef>(null);
  useEffect(() => {
    if (center) camera.current?.easeTo({ center, zoom: 15 });
  }, [center]);
  const data = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: issues.map((i) => ({
        type: 'Feature' as const,
        geometry: {
          type: 'Point' as const,
          coordinates: [i.location.longitude, i.location.latitude],
        },
        properties: { id: i.id },
      })),
    }),
    [issues],
  );
  return (
    <Map
      style={{ flex: 1 }}
      mapStyle="https://tiles.openfreemap.org/styles/liberty"
      onRegionDidChange={(e) =>
        onBounds(e.nativeEvent.bounds.map((n) => n.toFixed(4)).join(','))
      }
    >
      <Camera
        ref={camera}
        initialViewState={{ center: center ?? [79, 22], zoom: center ? 15 : 4 }}
      />
      {showUser && <UserLocation />}
      <GeoJSONSource
        ref={source}
        id="issues"
        data={data}
        cluster
        clusterRadius={46}
        onPress={async (e) => {
          const f = e.nativeEvent.features[0];
          if (!f || f.geometry.type !== 'Point') return;
          if (f.properties?.cluster) {
            const zoom = await source.current?.getClusterExpansionZoom(
              f.properties.cluster_id,
            );
            camera.current?.easeTo({
              center: [f.geometry.coordinates[0], f.geometry.coordinates[1]],
              zoom: zoom ?? 15,
            });
            return;
          }
          const hit = issues.find((i) => i.id === f.properties?.id);
          if (hit) onSelect(hit);
        }}
      >
        <Layer
          id="markers"
          type="circle"
          paint={{
            'circle-color': '#087F8C',
            'circle-radius': ['case', ['has', 'point_count'], 18, 9],
            'circle-stroke-color': '#fff',
            'circle-stroke-width': 2,
          }}
        />
        <Layer
          id="counts"
          type="symbol"
          filter={['has', 'point_count']}
          layout={{
            'text-field': ['get', 'point_count_abbreviated'],
            'text-size': 12,
          }}
          paint={{ 'text-color': '#ffffff' }}
        />
      </GeoJSONSource>
    </Map>
  );
}
