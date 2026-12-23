import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.tehzuh.hadestimearena',
  appName: 'Hades Time Arena',
  webDir: 'dist',
  backgroundColor: '#0a0a0c',
  android: {
    allowMixedContent: false,
    backgroundColor: '#0a0a0c',
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  server: {
    androidScheme: 'https',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 900,
      launchAutoHide: true,
      backgroundColor: '#0a0a0c',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
    StatusBar: {
      overlaysWebView: true,
      style: 'DARK',
      backgroundColor: '#0a0a0c',
    },
  },
};

export default config;
