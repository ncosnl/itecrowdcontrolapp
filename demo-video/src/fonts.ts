import { loadFont } from '@remotion/fonts';
import { staticFile } from 'remotion';

export const FONT_DISPLAY = 'CrowdSora';
export const FONT_BODY = 'CrowdInstrument';
export const FONT_MONO = 'CrowdMono';

let loaded = false;

export async function ensureDemoFonts() {
  if (loaded) return;
  loaded = true;
  await Promise.all([
    loadFont({
      family: FONT_DISPLAY,
      url: staticFile('fonts/Sora_600SemiBold.ttf'),
      weight: '600',
    }),
    loadFont({
      family: FONT_DISPLAY,
      url: staticFile('fonts/Sora_700Bold.ttf'),
      weight: '700',
    }),
    loadFont({
      family: FONT_BODY,
      url: staticFile('fonts/InstrumentSans_400Regular.ttf'),
      weight: '400',
    }),
    loadFont({
      family: FONT_BODY,
      url: staticFile('fonts/InstrumentSans_500Medium.ttf'),
      weight: '500',
    }),
    loadFont({
      family: FONT_BODY,
      url: staticFile('fonts/InstrumentSans_600SemiBold.ttf'),
      weight: '600',
    }),
    loadFont({
      family: FONT_MONO,
      url: staticFile('fonts/RedHatMono_500Medium.ttf'),
      weight: '500',
    }),
  ]);
}
