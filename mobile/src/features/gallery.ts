import type { ImagePickerAsset } from 'expo-image-picker';
import { galleryMetadata } from './provenance';

export async function readGallery(asset: ImagePickerAsset) {
  return galleryMetadata(asset.exif ?? null);
}
