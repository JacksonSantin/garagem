// Atualização dentro do app: consulta a última release no GitHub e, no Android,
// baixa e instala o APK assinado através do plugin nativo AppUpdater.
import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { isNative } from './native';

export const REPO = 'JacksonSantin/garagem-up';
export const RELEASES_API = `https://api.github.com/repos/${REPO}/releases/latest`;
export const RELEASES_PAGE = `https://github.com/${REPO}/releases`;
export const CACHE_KEY = 'garagem-up-updater-v1';
export const CACHE_TTL_MS = 5 * 60 * 1000;

export interface NativeInfo {
  versionName: string;
  versionCode: number;
  canInstall: boolean;
  packageName: string;
}

export interface DownloadProgress {
  progress: number;
  received: number;
  total: number;
}

interface AppUpdaterPlugin {
  getInfo(): Promise<NativeInfo>;
  openInstallPermission(): Promise<void>;
  installUpdate(options: { url: string; versionCode: number }): Promise<{ status: 'installing' | 'permission' }>;
  addListener(event: 'download', cb: (data: DownloadProgress) => void): Promise<PluginListenerHandle>;
}

export const AppUpdater = registerPlugin<AppUpdaterPlugin>('AppUpdater');

export interface InstalledInfo {
  versionName: string;
  versionCode: number;
  canInstall: boolean;
  native: boolean;
}

export interface ReleaseInfo {
  tag: string;
  versionName: string;
  build: number;
  title: string;
  notes: string;
  apkName: string | null;
  apkUrl: string | null;
  size: number | null;
  publishedAt: string | null;
  htmlUrl: string | null;
}

export type UpdaterErrorCode =
  | 'network'
  | 'rate_limit'
  | 'http'
  | 'no_release'
  | 'invalid_data'
  | 'invalid'
  | 'invalid_url'
  | 'storage_failed'
  | 'not_newer'
  | 'signature_mismatch'
  | 'install_failed'
  | 'settings_failed'
  | 'unknown';

export interface UpdateCheck {
  ok: boolean;
  installed: InstalledInfo;
  release: ReleaseInfo | null;
  hasUpdate: boolean;
  error?: UpdaterErrorCode;
  fromCache: boolean;
}

/** "v1.0.0-build.7" → { versionName: "1.0.0", build: 7 } */
export function parseTag(tag: string): { versionName: string; build: number } | null {
  const m = /^v?(\d+(?:\.\d+)*)-build\.(\d+)$/i.exec(tag.trim());
  if (!m) return null;
  const build = Number(m[2]);
  if (!Number.isFinite(build) || build <= 0) return null;
  return { versionName: m[1], build };
}

/** Extrai as informações úteis da resposta JSON da API de releases do GitHub. */
export function parseRelease(payload: unknown): ReleaseInfo | null {
  if (!payload || typeof payload !== 'object') return null;
  const data = payload as Record<string, unknown>;
  if (data.draft === true) return null;
  const tag = typeof data.tag_name === 'string' ? data.tag_name : '';
  const parsed = parseTag(tag);
  if (!parsed) return null;
  const assets = Array.isArray(data.assets) ? (data.assets as Record<string, unknown>[]) : [];
  const apks = assets.filter(
    (a) =>
      a &&
      typeof a.name === 'string' &&
      a.name.toLowerCase().endsWith('.apk') &&
      typeof a.browser_download_url === 'string',
  );
  const apk = apks.find((a) => (a.name as string).toLowerCase().startsWith('garagemup')) ?? apks[0] ?? null;
  return {
    tag,
    versionName: parsed.versionName,
    build: parsed.build,
    title: typeof data.name === 'string' && data.name.trim() ? data.name.trim() : tag,
    notes: typeof data.body === 'string' ? data.body.trim() : '',
    apkName: apk ? (apk.name as string) : null,
    apkUrl: apk ? (apk.browser_download_url as string) : null,
    size: apk && typeof apk.size === 'number' ? apk.size : null,
    publishedAt: typeof data.published_at === 'string' ? data.published_at : null,
    htmlUrl: typeof data.html_url === 'string' ? data.html_url : null,
  };
}

/** O release é mais novo que o build instalado? */
export function isNewerRelease(release: ReleaseInfo, installed: Pick<InstalledInfo, 'versionCode'>): boolean {
  return release.build > installed.versionCode;
}

function defaultStorage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

interface CachedRelease {
  fetchedAt: number;
  release: ReleaseInfo;
}

export function readCache(storage: Storage | null = defaultStorage()): CachedRelease | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(CACHE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as CachedRelease;
    if (!data || typeof data.fetchedAt !== 'number' || !data.release || typeof data.release.tag !== 'string') return null;
    return data;
  } catch {
    return null;
  }
}

export function writeCache(release: ReleaseInfo, now: number, storage: Storage | null = defaultStorage()): void {
  if (!storage) return;
  try {
    storage.setItem(CACHE_KEY, JSON.stringify({ fetchedAt: now, release } satisfies CachedRelease));
  } catch {
    // sem espaço: ignora o cache
  }
}

export function clearCache(storage: Storage | null = defaultStorage()): void {
  try {
    storage?.removeItem(CACHE_KEY);
  } catch {
    // ignora
  }
}

export async function getInstalledInfo(): Promise<InstalledInfo> {
  if (isNative) {
    try {
      const info = await AppUpdater.getInfo();
      return {
        versionName: info.versionName || '1.0.0',
        versionCode: info.versionCode || 0,
        canInstall: info.canInstall !== false,
        native: true,
      };
    } catch {
      return { versionName: '1.0.0', versionCode: 0, canInstall: false, native: true };
    }
  }
  return { versionName: '1.0.0', versionCode: 0, canInstall: false, native: false };
}

export interface FetchOptions {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export async function fetchLatestRelease(opts: FetchOptions = {}): Promise<ReleaseInfo> {
  const doFetch = opts.fetchImpl ?? fetch;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), opts.timeoutMs ?? 12000) : null;
  let res: Response;
  try {
    res = await doFetch(RELEASES_API, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: controller?.signal,
    });
  } catch {
    throw new UpdaterError('network');
  } finally {
    if (timer) clearTimeout(timer);
  }
  if (res.status === 404) throw new UpdaterError('no_release');
  if (res.status === 403 || res.status === 429) {
    const remaining = res.headers?.get?.('x-ratelimit-remaining');
    if (remaining === '0' || res.status === 429) throw new UpdaterError('rate_limit');
    throw new UpdaterError('http');
  }
  if (!res.ok) throw new UpdaterError('http');
  let json: unknown;
  try {
    json = await res.json();
  } catch {
    throw new UpdaterError('invalid_data');
  }
  const release = parseRelease(json);
  if (!release) throw new UpdaterError('invalid_data');
  return release;
}

export class UpdaterError extends Error {
  code: UpdaterErrorCode;
  constructor(code: UpdaterErrorCode) {
    super(code);
    this.code = code;
  }
}

export interface CheckOptions {
  force?: boolean;
  installed?: InstalledInfo;
  fetchImpl?: typeof fetch;
  now?: () => number;
  storage?: Storage | null;
}

/** Consulta se há uma versão mais nova (com cache de 5 minutos e fallback para o cache em falha de rede). */
export async function checkForUpdate(opts: CheckOptions = {}): Promise<UpdateCheck> {
  const now = opts.now ?? (() => Date.now());
  const storage = opts.storage === undefined ? defaultStorage() : opts.storage;
  const installed = opts.installed ?? (await getInstalledInfo());
  const cached = readCache(storage);
  const fresh = cached && now() - cached.fetchedAt < CACHE_TTL_MS;
  if (cached && fresh && !opts.force) {
    return {
      ok: true,
      installed,
      release: cached.release,
      hasUpdate: isNewerRelease(cached.release, installed),
      fromCache: true,
    };
  }
  try {
    const release = await fetchLatestRelease({ fetchImpl: opts.fetchImpl });
    writeCache(release, now(), storage);
    return {
      ok: true,
      installed,
      release,
      hasUpdate: isNewerRelease(release, installed),
      fromCache: false,
    };
  } catch (err) {
    const code: UpdaterErrorCode = err instanceof UpdaterError ? err.code : 'unknown';
    return {
      ok: false,
      installed,
      release: cached?.release ?? null,
      hasUpdate: cached ? isNewerRelease(cached.release, installed) : false,
      error: code,
      fromCache: !!cached,
    };
  }
}

export function updaterErrorMessage(code: string): string {
  switch (code) {
    case 'network':
      return 'Sem conexão com o GitHub. Verifique sua internet e tente de novo.';
    case 'rate_limit':
      return 'O GitHub limitou as consultas por agora. Tente novamente em alguns minutos.';
    case 'http':
      return 'O GitHub respondeu com erro. Tente novamente em instantes.';
    case 'no_release':
      return 'Ainda não há nenhuma versão publicada no GitHub.';
    case 'invalid_data':
      return 'A resposta do GitHub não parece uma versão válida do app.';
    case 'signature_mismatch':
      return 'O APK baixado tem uma assinatura diferente deste app. Instale apenas versões oficiais.';
    case 'not_newer':
      return 'O arquivo baixado não é mais novo que a versão já instalada.';
    case 'invalid':
      return 'O arquivo de atualização baixado é inválido. Tente novamente.';
    case 'invalid_url':
      return 'Endereço de download inválido.';
    case 'storage_failed':
      return 'Não foi possível salvar o download no aparelho. Libere espaço e tente de novo.';
    case 'settings_failed':
      return 'Não foi possível abrir as configurações do Android. Abra manualmente: Configurações › Apps › Acesso especial.';
    case 'install_failed':
      return 'Não foi possível abrir o instalador do Android. Tente novamente.';
    default:
      return 'Não foi possível concluir a atualização. Tente novamente.';
  }
}

export interface InstallOptions {
  onProgress?: (p: DownloadProgress) => void;
}

/** Baixa o APK da release e abre o instalador do Android. */
export async function downloadAndInstall(
  release: ReleaseInfo,
  opts: InstallOptions = {},
): Promise<{ status: 'installing' | 'permission' }> {
  if (!release.apkUrl) {
    throw new UpdaterError('invalid');
  }
  let handle: PluginListenerHandle | null = null;
  if (opts.onProgress) {
    try {
      handle = await AppUpdater.addListener('download', (data) => {
        opts.onProgress?.({
          progress: Math.max(0, Math.min(100, Number(data.progress) || 0)),
          received: Number(data.received) || 0,
          total: Number(data.total) || 0,
        });
      });
    } catch {
      handle = null;
    }
  }
  try {
    const res = await AppUpdater.installUpdate({ url: release.apkUrl, versionCode: release.build });
    return { status: res?.status === 'permission' ? 'permission' : 'installing' };
  } catch (err) {
    const code = (err as { code?: string })?.code;
    throw new UpdaterError(normalizeInstallError(code));
  } finally {
    try {
      await handle?.remove();
    } catch {
      // ignora
    }
  }
}

function normalizeInstallError(code: string | undefined): UpdaterErrorCode {
  if (code && ['network', 'http', 'invalid', 'invalid_url', 'storage_failed', 'not_newer', 'signature_mismatch', 'install_failed', 'settings_failed'].includes(code)) {
    return code as UpdaterErrorCode;
  }
  return 'unknown';
}

export async function openInstallPermission(): Promise<boolean> {
  if (!isNative) return false;
  try {
    await AppUpdater.openInstallPermission();
    return true;
  } catch {
    return false;
  }
}
