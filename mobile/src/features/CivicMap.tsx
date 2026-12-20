import { useEffect, useRef } from 'react';
import * as L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { MapProps } from './mapTypes';
import { color } from '../design/ui';

// Metro selects CivicMap.native.tsx on Android and iOS.
export default function CivicMap({
  issues,
  center,
  onBounds,
  onSelect,
  showUser,
}: MapProps) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const longitude = center?.[0];
  const latitude = center?.[1];

  useEffect(() => {
    if (!container.current) return;
    const view = L.map(container.current, { worldCopyJump: true }).setView(
      [22, 79],
      4,
    );
    map.current = view;
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(view);
    const resize = new ResizeObserver(() => view.invalidateSize());
    resize.observe(container.current);
    return () => {
      resize.disconnect();
      view.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const view = map.current;
    if (!view || latitude === undefined || longitude === undefined) return;
    view.setView([latitude, longitude], 15);
    if (!showUser) return;
    const position = L.circleMarker([latitude, longitude], {
      color: '#2864dc',
      radius: 8,
    }).addTo(view);
    return () => {
      position.remove();
    };
  }, [latitude, longitude, showUser]);

  useEffect(() => {
    const view = map.current;
    if (!view) return;
    function updateBounds() {
      const bounds = view!.getBounds();
      const west = Math.max(-180, bounds.getWest());
      const east = Math.min(180, bounds.getEast());
      onBounds(
        [west, bounds.getSouth(), east, bounds.getNorth()]
          .map((value) => value.toFixed(4))
          .join(','),
      );
    }
    updateBounds();
    view.on('moveend', updateBounds);
    return () => {
      view.off('moveend', updateBounds);
    };
  }, [onBounds]);

  useEffect(() => {
    if (!map.current) return;
    const markers = L.layerGroup().addTo(map.current);
    for (const issue of issues) {
      const { latitude, longitude } = issue.location;
      const label = document.createElement('span');
      label.textContent = issue.title;
      L.circleMarker([latitude, longitude], {
        radius: 10,
        weight: 2,
        color: color.white,
        fillColor: color.teal,
        fillOpacity: 1,
      })
        .bindTooltip(label)
        .on('click', () => onSelect(issue))
        .addTo(markers);
    }
    return () => {
      markers.remove();
    };
  }, [issues, onSelect]);

  return (
    <div
      ref={container}
      aria-label="Civic issues map"
      style={{ flex: 1, minHeight: 150, zIndex: 0 }}
    />
  );
}
