import * as Picker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';
import * as Crypto from 'expo-crypto';
import { supabase } from '../auth/supabase';
export async function chooseAck() {
  const r = await Picker.getDocumentAsync({
    type: ['application/pdf', 'image/jpeg'],
    copyToCacheDirectory: true,
  });
  return r.canceled ? undefined : r.assets[0];
}
export async function uploadAck(a: Picker.DocumentPickerAsset) {
  const s = (await supabase?.auth.getSession())?.data.session;
  if (!supabase || !s) throw new Error('Sign in to upload documents.');
  const pdf =
    a.mimeType === 'application/pdf' || a.name.toLowerCase().endsWith('.pdf');
  const path = s.user.id + '/' + Crypto.randomUUID() + (pdf ? '.pdf' : '.jpg');
  const bytes =
    Platform.OS === 'web'
      ? await (await fetch(a.uri)).arrayBuffer()
      : await new File(a.uri).arrayBuffer();
  if (bytes.byteLength > 5242880)
    throw new Error('Choose a document smaller than 5 MB.');
  const { error } = await supabase.storage
    .from('civic-acknowledgements')
    .upload(path, bytes, {
      contentType: pdf ? 'application/pdf' : 'image/jpeg',
    });
  if (error) throw error;
  return { path, timestamp: new Date().toISOString() };
}
