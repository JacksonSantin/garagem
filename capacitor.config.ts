import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.garagemup.app',
  appName: 'Garagem Up',
  webDir: 'dist',
  backgroundColor: '#0f1014',
  android: { allowMixedContent: false, webContentsDebuggingEnabled: false },
  plugins: {
    SplashScreen: { launchShowDuration: 500, backgroundColor: '#0f1014', showSpinner: false },
    LocalNotifications: { smallIcon: 'ic_stat_icon', iconColor: '#FA7D1E' },
  },
};

export default config;
