import { ApiError } from '../api/client';

type Translate = (en: string, hi: string) => string;

export function locationMessage(code: number, t: Translate) {
  if (code === 1)
    return t(
      'Location access is blocked. Allow location for this site in browser and device settings, then try again.',
      'स्थान की अनुमति बंद है। ब्राउज़र और डिवाइस की सेटिंग में इस साइट को अनुमति दें और फिर कोशिश करें।',
    );
  if (code === 3)
    return t(
      'Finding your location took too long. Check your signal and try again.',
      'स्थान मिलने में देर हो गई। सिग्नल जाँचें और फिर कोशिश करें।',
    );
  return t(
    'Your browser could not determine your location. Turn on location services or browse all areas.',
    'ब्राउज़र को आपका स्थान नहीं मिला। स्थान सेवा चालू करें या सभी क्षेत्र देखें।',
  );
}

export function nearbyError(error: Error, t: Translate) {
  if (error instanceof ApiError) {
    if (error.status === 400)
      return t(
        'The server rejected these coordinates. Use your location again.',
        'स्थान के निर्देशांक अमान्य हैं। दोबारा अपना स्थान लें।',
      );
    if (!error.status || error.status < 500) return error.message;
    return t(
      'Your location was found, but the server could not load reports within 5 km. Retry or show all areas.',
      'आपका स्थान मिल गया, लेकिन सर्वर 5 किमी के अंदर की रिपोर्ट नहीं ला सका। फिर कोशिश करें या सभी क्षेत्र देखें।',
    );
  }
  return t(
    'Your location was found, but CivicTrace could not be reached. Check your connection and retry.',
    'स्थान मिल गया, लेकिन CivicTrace से संपर्क नहीं हुआ। इंटरनेट जाँचें और फिर कोशिश करें।',
  );
}

export function browserLocation(t: Translate) {
  return new Promise<GeolocationCoordinates>((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error(locationMessage(2, t)));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve(coords),
      ({ code }) => reject(new Error(locationMessage(code, t))),
      { timeout: 15000, maximumAge: 60000 },
    );
  });
}
