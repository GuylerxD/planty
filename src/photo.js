// Turns a camera or gallery file into a tiny JPEG data URL that is stored with the plant in localStorage.
// Re-encoding also drops EXIF, including the GPS location.
import { MAX_PHOTO_CHARS } from './logic/state.js';

const ATTEMPTS = [[400, 0.6], [400, 0.45], [320, 0.45], [240, 0.4]]; // longest side in px, JPEG quality

function decode(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    const done = (fn, value) => { URL.revokeObjectURL(url); fn(value); };
    // <img> applies the EXIF rotation, so portrait photos stay upright.
    img.onload = () => done(resolve, img);
    img.onerror = () => done(reject, new Error('לא ניתן לפתוח את התמונה. אפשר לנסות תמונה אחרת או לצלם מחדש.'));
    img.src = url;
  });
}

/** Resolves to a data URL of at most MAX_PHOTO_CHARS, or throws an Error with a Hebrew message. */
export async function shrinkPhoto(file) {
  const img = await decode(file);
  const { naturalWidth: w, naturalHeight: h } = img;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  let result = null;
  if (ctx && w && h) {
    for (const [side, quality] of ATTEMPTS) {
      const scale = Math.min(1, side / Math.max(w, h));
      canvas.width = Math.max(1, Math.round(w * scale));
      canvas.height = Math.max(1, Math.round(h * scale));
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const url = canvas.toDataURL('image/jpeg', quality);
      if (url.startsWith('data:image/jpeg;base64,') && url.length <= MAX_PHOTO_CHARS) { result = url; break; }
    }
  }
  canvas.width = canvas.height = 0; // iOS keeps canvas memory until the size is zero
  if (result) return result;
  throw new Error('לא הצלחנו להקטין את התמונה. אפשר לנסות תמונה אחרת.');
}
