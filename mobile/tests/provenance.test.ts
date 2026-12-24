import test from 'node:test';
import assert from 'node:assert/strict';
import { galleryMetadata } from '../src/features/provenance';

test('gallery preserves EXIF date, offset and signed GPS coordinates', () => {
  const info = galleryMetadata({
    DateTimeOriginal: '2024:01:02 12:30:00',
    OffsetTimeOriginal: '+05:30',
    GPSLatitude: [28, 30, 0],
    GPSLatitudeRef: 'N',
    GPSLongitude: 77,
    GPSLongitudeRef: 'W',
  });
  assert.equal(info.capturedAt, '2024-01-02T07:00:00.000Z');
  assert.deepEqual(info.gps, { latitude: 28.5, longitude: -77 });
  assert.deepEqual(galleryMetadata(null), { source: 'gallery' });
});
