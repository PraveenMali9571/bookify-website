import { Font } from '@react-pdf/renderer';

let fontsRegistered = false;

/**
 * Registers local embeddable TTF fonts for both browser (/fonts/...) and Node.js (file path).
 * Idempotent: safe to call multiple times.
 */
export function registerBookifyPdfFonts(basePathOrUrl = '/fonts'): void {
  if (fontsRegistered) return;
  const base = basePathOrUrl.replace(/\/+$/, '');

  Font.register({
    family: 'BookifySans',
    fonts: [
      { src: `${base}/LiberationSans-Regular.ttf`, fontWeight: 'normal' },
      { src: `${base}/LiberationSans-Bold.ttf`, fontWeight: 'bold' },
    ],
  });

  Font.register({
    family: 'BookifyMono',
    fonts: [
      { src: `${base}/LiberationMono-Regular.ttf`, fontWeight: 'normal' },
      { src: `${base}/LiberationMono-Bold.ttf`, fontWeight: 'bold' },
    ],
  });

  Font.register({
    family: 'BookifyDevanagari',
    fonts: [
      { src: `${base}/NotoSansDevanagari-Regular.ttf`, fontWeight: 'normal' },
      { src: `${base}/NotoSansDevanagari-Bold.ttf`, fontWeight: 'bold' },
    ],
  });

  fontsRegistered = true;
}
