export interface Colors {
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  onSecondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  tertiary: string;
  onTertiary: string;
  tertiaryContainer: string;
  onTertiaryContainer: string;
  error: string;
  onError: string;
  errorContainer: string;
  onErrorContainer: string;
  background: string;
  onBackground: string;
  surface: string;
  surfaceContainerLowest: string;
  surfaceContainerLow: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;
  surfaceContainerHighest: string;
  onSurface: string;
  surfaceVariant: string;
  onSurfaceVariant: string;
  outline: string;
  outlineVariant: string;
  inverseSurface: string;
  inverseOnSurface: string;
  inversePrimary: string;
}

export const lightColors: Colors = {
  primary: '#005C55',
  onPrimary: '#FFFFFF',
  primaryContainer: '#0F766E',
  onPrimaryContainer: '#A3FAEF',
  secondary: '#416900',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#ACF847',
  onSecondaryContainer: '#457000',
  tertiary: '#7F4025',
  onTertiary: '#FFFFFF',
  tertiaryContainer: '#9C573A',
  onTertiaryContainer: '#FFE5DB',
  error: '#BA1A1A',
  onError: '#FFFFFF',
  errorContainer: '#FFDAD6',
  onErrorContainer: '#93000A',
  background: '#F7FBF4',
  onBackground: '#181D19',
  surface: '#F7FBF4',
  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerLow: '#F1F5EE',
  surfaceContainer: '#EBEFE8',
  surfaceContainerHigh: '#E5E9E3',
  surfaceContainerHighest: '#E0E4DD',
  onSurface: '#181D19',
  surfaceVariant: '#D9E5E2',
  onSurfaceVariant: '#3E4947',
  outline: '#6E7977',
  outlineVariant: '#BDC9C6',
  inverseSurface: '#2D322D',
  inverseOnSurface: '#EEF2EB',
  inversePrimary: '#80D5CB',
};

export const darkColors: Colors = {
  primary: '#80D5CB',
  onPrimary: '#003733',
  primaryContainer: '#0F766E',
  onPrimaryContainer: '#A3FAEF',
  secondary: '#94DE2D',
  onSecondary: '#1F3700',
  secondaryContainer: '#7AC100',
  onSecondaryContainer: '#2C4900',
  tertiary: '#FFB598',
  onTertiary: '#552007',
  tertiaryContainer: '#9C573A',
  onTertiaryContainer: '#FFE5DB',
  error: '#FFB4AB',
  onError: '#690005',
  errorContainer: '#93000A',
  onErrorContainer: '#FFDAD6',
  background: '#101411',
  onBackground: '#E0E4DD',
  surface: '#101411',
  surfaceContainerLowest: '#0B0F0C',
  surfaceContainerLow: '#181D19',
  surfaceContainer: '#1C211D',
  surfaceContainerHigh: '#262B27',
  surfaceContainerHighest: '#313631',
  onSurface: '#E0E4DD',
  surfaceVariant: '#3E4947',
  onSurfaceVariant: '#BDC9C6',
  outline: '#889391',
  outlineVariant: '#3E4947',
  inverseSurface: '#E0E4DD',
  inverseOnSurface: '#2D322D',
  inversePrimary: '#006A63',
};

export const font = {
  display: 'Sora_600SemiBold',
  displayBold: 'Sora_700Bold',
  body: 'InstrumentSans_400Regular',
  bodyMedium: 'InstrumentSans_500Medium',
  bodyBold: 'InstrumentSans_600SemiBold',
  mono: 'RedHatMono_500Medium',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 6, md: 12, lg: 16, xl: 20, full: 999 };
