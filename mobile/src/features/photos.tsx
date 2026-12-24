import { readGallery } from './gallery';
import { evidenceLabel, type Metadata } from './provenance';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Picker from 'expo-image-picker';
import * as Manipulator from 'expo-image-manipulator';
import * as Location from 'expo-location';
import * as Crypto from 'expo-crypto';
import { File } from 'expo-file-system';
import { useRef, useState } from 'react';
import { Image, Modal, Platform, View } from 'react-native';
import { Text } from './locale';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Capture } from '@civictrace/contracts';
import { supabase } from '../auth/supabase';
import { Action, styles } from '../design/ui';
import { Feedback, useTask, useLanguage } from './common';

export type LocalPhoto = Metadata & {
  uri: string;
  timestamp: string;
  id: string;
  width: number;
  height: number;
};
async function currentFix() {
  const { granted } = await Location.requestForegroundPermissionsAsync();
  if (!granted)
    throw new Error(
      'Enable location access to associate evidence with this site.',
    );
  const { coords } = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.High,
  });
  return {
    latitude: coords.latitude,
    longitude: coords.longitude,
    accuracy: coords.accuracy,
  };
}
export async function locate(
  gps?: Metadata['gps'],
): Promise<Capture['location']> {
  const coords = gps ?? (await currentFix());
  const address =
    Platform.OS === 'web'
      ? []
      : await Location.reverseGeocodeAsync(coords).catch(() => []);
  const a = address[0];
  return {
    latitude: coords.latitude,
    longitude: coords.longitude,
    accuracy: coords.accuracy ?? null,
    address: a
      ? [a.street, a.district, a.city, a.region].filter(Boolean).join(', ')
      : '',
  };
}
export function Photos({
  value,
  onChange,
  disabled = false,
  limit = 5,
}: {
  value: LocalPhoto[];
  onChange: (p: LocalPhoto[]) => void;
  disabled?: boolean;
  limit?: number;
}) {
  const { lang } = useLanguage();
  const [, permission] = useCameraPermissions(),
    [camera, setCamera] = useState(false),
    [ready, setReady] = useState(false);
  const ref = useRef<CameraView>(null),
    task = useTask();
  const add = (p: { uri: string; width: number; height: number }) => ({
    uri: p.uri,
    width: p.width,
    height: p.height,
    timestamp: new Date().toISOString(),
    id: Crypto.randomUUID(),
  });
  return (
    <View style={{ gap: 10 }}>
      {value.map((p, i) => (
        <View key={p.id} style={{ gap: 8 }}>
          <Text style={styles.body}>{evidenceLabel(p, lang === 'hi')}</Text>
          <Image
            accessibilityLabel={'Evidence ' + (i + 1)}
            source={{ uri: p.uri }}
            style={{ width: 85, height: 70, borderRadius: 6 }}
          />
          <Action
            secondary
            label={'Remove photo ' + (i + 1)}
            disabled={disabled}
            onPress={() => onChange(value.filter((v) => v.id !== p.id))}
          />
        </View>
      ))}
      {value.length < limit && (
        <>
          <Action
            secondary
            label="Take photograph"
            disabled={disabled || task.busy}
            onPress={() =>
              task.run(async () => {
                if (!(await permission()).granted)
                  throw new Error('Enable camera access in Settings.');
                setReady(false);
                setCamera(true);
              })
            }
          />
          <Action
            secondary
            label="Choose photographs"
            disabled={disabled || task.busy}
            onPress={() =>
              task.run(async () => {
                const selection = await Picker.launchImageLibraryAsync({
                  mediaTypes: ['images'],
                  exif: true,
                  allowsMultipleSelection: limit - value.length > 1,
                  selectionLimit: limit - value.length,
                });
                if (!selection.canceled)
                  onChange([
                    ...value,
                    ...(await Promise.all(
                      selection.assets
                        .slice(0, limit - value.length)
                        .map(async (asset) => ({
                          ...add(asset),
                          ...(await readGallery(asset)),
                        })),
                    )),
                  ]);
              })
            }
          />
        </>
      )}
      <Feedback {...task} />
      <Modal visible={camera} onRequestClose={() => setCamera(false)}>
        <SafeAreaView style={{ flex: 1, gap: 8 }}>
          {camera && (
            <CameraView
              style={{ flex: 1 }}
              ref={ref}
              onCameraReady={() => setReady(true)}
              onMountError={() => {
                setCamera(false);
                void task.run(async () => {
                  throw new Error(
                    'Camera unavailable. Choose a photograph instead.',
                  );
                });
              }}
            />
          )}
          <Action
            label="Capture"
            disabled={!ready || task.busy}
            onPress={() =>
              task.run(async () => {
                const photo = await ref.current?.takePictureAsync({
                  quality: 0.85,
                });
                if (photo) {
                  const item = add(photo);
                  setCamera(false);
                  const fix = await currentFix().catch(() => undefined);
                  onChange([
                    ...value,
                    {
                      ...item,
                      source: 'camera',
                      capturedAt: item.timestamp,
                      gps: fix,
                    },
                  ]);
                }
                setCamera(false);
              })
            }
          />
          <Action
            secondary
            label="Close camera"
            onPress={() => setCamera(false)}
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
}
// Keep successful uploads available for retries within the current workflow.
export function usePhotoUpload() {
  const cache = useRef(new Map<string, Capture['photos'][number]>());
  const [progress, setProgress] = useState('');

  return {
    progress,
    setProgress,
    uploadPhotos: (photos: LocalPhoto[]) =>
      upload(photos, cache.current, setProgress),
    clearUploads: () => cache.current.clear(),
  };
}

export async function upload(
  list: LocalPhoto[],
  cache: Map<string, Capture['photos'][number]>,
  progress: (s: string) => void,
) {
  if (!list.length) throw new Error('Choose at least one photograph.');
  const client = supabase;
  const session = (await client?.auth.getSession())?.data.session;
  if (!client || !session) throw new Error('Sign in to upload evidence.');
  const photos: Capture['photos'] = [];
  for (const [i, p] of list.entries()) {
    const cached = cache.get(p.id);
    if (cached) {
      photos.push(cached);
      continue;
    }
    progress(`Uploading photograph ${i + 1} of ${list.length}…`);
    const resize =
      p.width >= p.height
        ? { width: Math.min(p.width, 1600) }
        : { height: Math.min(p.height, 1600) };
    const output = await Manipulator.manipulateAsync(p.uri, [{ resize }], {
      compress: 0.76,
      format: Manipulator.SaveFormat.JPEG,
    });
    const bytes =
      Platform.OS === 'web'
        ? await (await fetch(output.uri)).arrayBuffer()
        : await new File(output.uri).arrayBuffer();
    const path = `${session.user.id}/${Crypto.randomUUID()}.jpg`;
    const { error } = await client.storage
      .from('civic-evidence')
      .upload(path, bytes, { contentType: 'image/jpeg', upsert: false });
    if (error)
      throw new Error(
        'Evidence upload failed. Check your connection and retry.',
      );
    const ref = {
      path,
      timestamp: p.capturedAt ?? p.timestamp,
      source: p.source,
      capturedAt: p.capturedAt,
      gps: p.gps,
    };
    cache.set(p.id, ref);
    photos.push(ref);
  }
  return photos;
}
export function Progress({ message }: { message: string }) {
  return message ? (
    <Text accessibilityLiveRegion="polite" style={styles.body}>
      {message}
    </Text>
  ) : null;
}
