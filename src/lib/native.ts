import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Share } from '@capacitor/share';
import { StatusBar, Style } from '@capacitor/status-bar';
import type { Lembrete } from './types';
import { notificacoes } from './calc';

export const isNative = Capacitor.isNativePlatform();

export async function initNative(): Promise<void> {
  if (!isNative) return;
  try {
    await StatusBar.setOverlaysWebView({ overlay: false });
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: '#0f1014' });
  } catch {
    // StatusBar pode não estar disponível em alguns aparelhos.
  }
}

export function onBackButton(handler: () => boolean): () => void {
  if (!isNative) return () => undefined;
  const listener = App.addListener('backButton', () => {
    if (!handler()) void App.exitApp();
  });
  return () => void listener.then((l) => l.remove());
}

/** Reagenda todos os avisos por data. Devolve false se o Android negou a permissão. */
export async function syncNotifications(lembretes: Lembrete[]): Promise<boolean> {
  if (!isNative) return true;
  const pending = await LocalNotifications.getPending();
  if (pending.notifications.length) await LocalNotifications.cancel({ notifications: pending.notifications });
  const list = notificacoes(lembretes, new Date());
  if (!list.length) return true;
  let perm = await LocalNotifications.checkPermissions();
  if (perm.display !== 'granted') perm = await LocalNotifications.requestPermissions();
  if (perm.display !== 'granted') return false;
  await LocalNotifications.schedule({
    notifications: list.map((n, i) => ({ id: i + 1, title: n.title, body: n.body, schedule: { at: n.at, allowWhileIdle: true } })),
  });
  return true;
}

/** Compartilha um arquivo (Android) ou baixa (navegador). `data` é texto ou data URL. */
export async function shareFile(name: string, data: string): Promise<void> {
  const isDataUrl = data.startsWith('data:');
  if (isNative) {
    const { uri } = await Filesystem.writeFile({
      path: name,
      data: isDataUrl ? data.slice(data.indexOf(',') + 1) : data,
      directory: Directory.Cache,
      ...(isDataUrl ? {} : { encoding: Encoding.UTF8 }),
    });
    await Share.share({ files: [uri] });
    return;
  }
  const a = document.createElement('a');
  a.href = isDataUrl ? data : URL.createObjectURL(new Blob([data], { type: 'application/json' }));
  a.download = name;
  a.click();
}
