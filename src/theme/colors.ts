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
  warning: string;
  onWarning: string;
  accentLime: string;
  inputBackground: string;
  onSurfacePlaceholder: string;
}

export const lightColors: Colors = {
  primary: '#005C55',
  onPrimary: '#FFFFFF',
  primaryContainer: '#E0F2EF',
  onPrimaryContainer: '#004A44',
  secondary: '#325800',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#E3F7C4',
  onSecondaryContainer: '#233E00',
  tertiary: '#A14A1B',
  onTertiary: '#FFFFFF',
  tertiaryContainer: '#FDE7D9',
  onTertiaryContainer: '#6A2D0C',
  error: '#BA1A1A',
  onError: '#FFFFFF',
  errorContainer: '#FCDAD7',
  onErrorContainer: '#7F0A0E',
  background: '#F7FBF4',
  onBackground: '#181D19',
  surface: '#F7FBF4',
  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerLow: '#EFF4EC',
  surfaceContainer: '#E8EEE5',
  surfaceContainerHigh: '#E1E7DF',
  surfaceContainerHighest: '#D9E0D7',
  onSurface: '#181D19',
  surfaceVariant: '#D9E5E2',
  onSurfaceVariant: '#3E4947',
  outline: '#5B6764',
  outlineVariant: '#C7D2CF',
  inverseSurface: '#2D322D',
  inverseOnSurface: '#EEF2EB',
  inversePrimary: '#80D5CB',
  warning: '#C98A00',
  onWarning: '#FFFFFF',
  accentLime: '#8CE024',
  inputBackground: '#FFFFFF',
  onSurfacePlaceholder: '#55615E',
};

export const darkColors: Colors = {
  primary: '#80D5CB',
  onPrimary: '#003733',
  primaryContainer: '#114440',
  onPrimaryContainer: '#A3FAEF',
  secondary: '#9CE64C',
  onSecondary: '#1A3000',
  secondaryContainer: '#1C3414',
  onSecondaryContainer: '#C5F48E',
  tertiary: '#F5A664',
  onTertiary: '#4A2005',
  tertiaryContainer: '#3D2412',
  onTertiaryContainer: '#FFD8B5',
  error: '#FF8A80',
  onError: '#5E080B',
  errorContainer: '#4E161A',
  onErrorContainer: '#FFDAD6',
  background: '#101411',
  onBackground: '#E4E9E1',
  surface: '#101411',
  surfaceContainerLowest: '#0C100D',
  surfaceContainerLow: '#161B17',
  surfaceContainer: '#1C221D',
  surfaceContainerHigh: '#252B26',
  surfaceContainerHighest: '#2F3630',
  onSurface: '#E4E9E1',
  surfaceVariant: '#3E4947',
  onSurfaceVariant: '#BDC9C6',
  outline: '#94A19E',
  outlineVariant: '#313B38',
  inverseSurface: '#E4E9E1',
  inverseOnSurface: '#2D322D',
  inversePrimary: '#006A63',
  warning: '#FFCA28',
  onWarning: '#1A1400',
  accentLime: '#94DE2D',
  inputBackground: '#181E19',
  onSurfacePlaceholder: '#94A19E',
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
export const radius = { sm: 8, md: 12, lg: 16, xl: 20, full: 999 };
