import type { Capture } from '@civictrace/contracts';

export type Metadata = Omit<Capture['photos'][number], 'path' | 'timestamp'>;

function coordinate(value: unknown, ref: unknown) {
  if (
    Array.isArray(value) &&
    value.length === 3 &&
    value.every(Number.isFinite)
  ) {
    value = value[0] + value[1] / 60 + value[2] / 3600;
  }
  if (typeof value !== 'number') return NaN;
  return ref === 'S' || ref === 'W' ? -Math.abs(value) : value;
}

export function galleryMetadata(
  tags: Record<string, unknown> | null,
): Metadata {
  const info: Metadata = { source: 'gallery' };
  if (!tags) return info;
  const latitude = coordinate(
    tags.latitude ?? tags.GPSLatitude,
    tags.GPSLatitudeRef,
  );
  const longitude = coordinate(
    tags.longitude ?? tags.GPSLongitude,
    tags.GPSLongitudeRef,
  );
  if (Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180)
    info.gps = { latitude, longitude };
  const date = String(
    tags.DateTimeOriginal ?? tags.DateTimeDigitized ?? '',
  ).replace(/^(\d{4}):(\d\d):(\d\d) /, '$1-$2-$3T');
  const offset = String(tags.OffsetTimeOriginal ?? '');
  const time = Date.parse(
    date + (/^[+-]\d\d:\d\d$/.test(offset) ? offset : ''),
  );
  if (Number.isFinite(time)) info.capturedAt = new Date(time).toISOString();
  return info;
}

export function evidenceLabel(photo: Metadata, hi: boolean) {
  const source =
    photo.source === 'camera'
      ? hi
        ? 'कैमरा'
        : 'Camera'
      : photo.source === 'gallery'
        ? hi
          ? 'गैलरी'
          : 'Gallery'
        : hi
          ? 'स्रोत अज्ञात'
          : 'Unknown source';
  const time = photo.capturedAt
    ? new Date(photo.capturedAt).toLocaleString(hi ? 'hi-IN' : 'en-IN')
    : hi
      ? 'समय अज्ञात'
      : 'Capture time unknown';
  const gps = photo.gps
    ? hi
      ? 'फ़ोटो GPS उपलब्ध'
      : 'Photo GPS available'
    : hi
      ? 'फ़ोटो GPS उपलब्ध नहीं'
      : 'Photo GPS unavailable';
  return [source, time, gps].join(' · ');
}
