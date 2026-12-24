import type { Detail } from '@civictrace/contracts';
import { Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Directory, File } from 'expo-file-system';

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
async function imageData(url: string): Promise<string> {
  const r = await fetch(url);
  if (!r.ok)
    throw new Error('Refresh the case to renew access to its photographs.');
  const blob = await r.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () =>
      reject(new Error('Could not read the evidence photograph.'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(blob);
  });
}

export async function exportComplaint(
  complaint: Detail['complaints'][number],
  evidence: Detail['evidence'],
  save: boolean,
) {
  const images = evidence
    .filter((e) => complaint.body.includes(e.id))
    .slice(0, 3);
  const figures = [];
  for (const e of images) {
    const uri = await imageData(e.url);
    figures.push(
      `<figure><img src="${uri}" style="max-width:100%;max-height:380px"/><figcaption>${escapeHtml(e.capturedAt?.slice(0, 10) ?? (complaint.language === 'hi' ? 'समय अज्ञात' : 'Capture time unknown'))} · ${escapeHtml(e.id)}</figcaption></figure>`,
    );
  }
  const html = `<!doctype html><html lang="${complaint.language}"><head><meta charset="utf-8"><title>CivicTrace complaint</title></head><body style="font:16px sans-serif;padding:32px;color:#172b35"><h1>CivicTrace</h1><p style="white-space:pre-wrap;line-height:1.5">${escapeHtml(complaint.body)}</p>${figures.join('')}</body></html>`;
  if (Platform.OS === 'web') {
    const frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;width:0;height:0;border:0';
    const loaded = new Promise<void>((resolve) => {
      frame.onload = () => resolve();
    });
    frame.srcdoc = html;
    document.body.appendChild(frame);
    await loaded;
    const target = frame.contentWindow;
    if (!target) {
      frame.remove();
      throw new Error('Print preview is unavailable.');
    }
    target.addEventListener('afterprint', () => frame.remove(), { once: true });
    target.focus();
    target.print();
    return;
  }
  const { uri } = await Print.printToFileAsync({ html });
  const file = new File(uri);
  try {
    if (save && Platform.OS === 'android') {
      const folder = await Directory.pickDirectoryAsync();
      folder
        .createFile('CivicTrace-' + complaint.id + '.pdf', 'application/pdf')
        .write(await file.bytes());
    } else {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        UTI: 'com.adobe.pdf',
        dialogTitle: 'Save or share complaint',
      });
    }
  } finally {
    if (file.exists) file.delete();
  }
}
