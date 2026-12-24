import type { ImagePickerAsset } from 'expo-image-picker';
import { parse } from 'exifr';
import { galleryMetadata } from './provenance';

export async function readGallery(asset: ImagePickerAsset) {
  const tags = await parse(asset.file ?? asset.uri, {
    reviveValues: false,
    translateValues: false,
  }).catch(() => null);
  return galleryMetadata(tags);
}
