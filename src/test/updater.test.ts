import { describe, expect, it } from 'vitest';
import {
  CACHE_KEY,
  CACHE_TTL_MS,
  checkForUpdate,
  isNewerRelease,
  parseRelease,
  parseTag,
  updaterErrorMessage,
  type InstalledInfo,
  type ReleaseInfo,
} from '../lib/updater';

const releasePayload = {
  tag_name: 'v1.0.0-build.12',
  name: 'Garagem Up 1.0.0 (build 12)',
  body: 'Novidades:\n- Bonecos 3D',
  draft: false,
  html_url: 'https://github.com/JacksonSantin/garagem-up/releases/tag/v1.0.0-build.12',
  published_at: '2026-12-20T10:00:00Z',
  assets: [
    { name: 'GaragemUp-1.0.0.apk', size: 7_000_000, browser_download_url: 'https://github.com/JacksonSantin/garagem-up/releases/download/v1.0.0-build.12/GaragemUp-1.0.0.apk' },
    { name: 'source.zip', size: 100, browser_download_url: 'https://example.com/source.zip' },
  ],
};

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  } as unknown as Storage;
}

const nativeInstalled: InstalledInfo = { versionName: '1.0.0', versionCode: 10, canInstall: true, native: true };
const webInstalled: InstalledInfo = { versionName: '1.0.0', versionCode: 0, canInstall: false, native: false };

const okFetch = (payload: unknown = releasePayload, status = 200, headers: Record<string, string> = {}) =>
  (async () => new Response(status === 204 ? null : JSON.stringify(payload), { status, headers })) as unknown as typeof fetch;

describe('updater', () => {
  it('interpreta a tag de build', () => {
    expect(parseTag('v1.0.0-build.12')).toEqual({ versionName: '1.0.0', build: 12 });
    expect(parseTag('v2.3.4-build.7')).toEqual({ versionName: '2.3.4', build: 7 });
    expect(parseTag('v1.0.0')).toBeNull();
    expect(parseTag('v1.0.0-build.0')).toBeNull();
    expect(parseTag('qualquer-coisa')).toBeNull();
  });

  it('extrai release, asset APK e notas do JSON do GitHub', () => {
    const release = parseRelease(releasePayload)!;
    expect(release.tag).toBe('v1.0.0-build.12');
    expect(release.versionName).toBe('1.0.0');
    expect(release.build).toBe(12);
    expect(release.apkName).toBe('GaragemUp-1.0.0.apk');
    expect(release.apkUrl).toContain('GaragemUp-1.0.0.apk');
    expect(release.size).toBe(7_000_000);
    expect(release.notes).toContain('Bonecos 3D');
    expect(release.title).toBe('Garagem Up 1.0.0 (build 12)');
  });

  it('rejeita payloads inválidos, rascunhos e releases sem tag de build', () => {
    expect(parseRelease(null)).toBeNull();
    expect(parseRelease({ draft: true, tag_name: 'v1.0.0-build.3' })).toBeNull();
    expect(parseRelease({ tag_name: 'v1.0.0', assets: [] })).toBeNull();
    const semApk = parseRelease({ ...releasePayload, assets: [] })!;
    expect(semApk.apkUrl).toBeNull();
    expect(semApk.apkName).toBeNull();
  });

  it('compara o build da release com o build instalado', () => {
    const release = parseRelease(releasePayload)!;
    expect(isNewerRelease(release, nativeInstalled)).toBe(true);
    expect(isNewerRelease(release, { versionCode: 12 })).toBe(false);
    expect(isNewerRelease(release, { versionCode: 20 })).toBe(false);
  });

  it('detecta atualização disponível e grava no cache', async () => {
    const storage = memoryStorage();
    const res = await checkForUpdate({ installed: nativeInstalled, fetchImpl: okFetch(), storage, now: () => 1000 });
    expect(res.ok).toBe(true);
    expect(res.hasUpdate).toBe(true);
    expect(res.fromCache).toBe(false);
    expect(res.release?.tag).toBe('v1.0.0-build.12');
    expect(storage.getItem(CACHE_KEY)).toContain('build.12');
  });

  it('considera-se em dia quando o build instalado é igual ou maior', async () => {
    const storage = memoryStorage();
    const res = await checkForUpdate({ installed: { ...nativeInstalled, versionCode: 99 }, fetchImpl: okFetch(), storage, now: () => 1000 });
    expect(res.ok).toBe(true);
    expect(res.hasUpdate).toBe(false);
  });

  it('usa o cache dentro de 5 minutos e busca de novo depois ou com force', async () => {
    const storage = memoryStorage();
    let calls = 0;
    const countingFetch = (async (...args: Parameters<typeof fetch>) => {
      calls += 1;
      return okFetch()(...args);
    }) as typeof fetch;
    let t = 1000;
    await checkForUpdate({ installed: nativeInstalled, fetchImpl: countingFetch, storage, now: () => t });
    t += CACHE_TTL_MS - 1;
    const cached = await checkForUpdate({ installed: nativeInstalled, fetchImpl: countingFetch, storage, now: () => t });
    expect(cached.fromCache).toBe(true);
    expect(calls).toBe(1);
    t += 2;
    await checkForUpdate({ installed: nativeInstalled, fetchImpl: countingFetch, storage, now: () => t });
    expect(calls).toBe(2);
    await checkForUpdate({ installed: nativeInstalled, fetchImpl: countingFetch, storage, now: () => t, force: true });
    expect(calls).toBe(3);
  });

  it('trata erros de rede, rate limit, 404 e dados inválidos (com fallback para o cache)', async () => {
    const storage = memoryStorage();
    await checkForUpdate({ installed: nativeInstalled, fetchImpl: okFetch(), storage, now: () => 1000 });

    const offline = (async () => {
      throw new TypeError('Failed to fetch');
    }) as unknown as typeof fetch;
    const net = await checkForUpdate({ installed: nativeInstalled, fetchImpl: offline, storage, now: () => 10_000, force: true });
    expect(net.ok).toBe(false);
    expect(net.error).toBe('network');
    expect(net.release?.tag).toBe('v1.0.0-build.12');
    expect(net.hasUpdate).toBe(true);

    const limited = await checkForUpdate({
      installed: nativeInstalled,
      fetchImpl: okFetch({}, 403, { 'x-ratelimit-remaining': '0' }),
      storage: memoryStorage(),
      force: true,
    });
    expect(limited.error).toBe('rate_limit');

    const missing = await checkForUpdate({ installed: nativeInstalled, fetchImpl: okFetch({}, 404), storage: memoryStorage(), force: true });
    expect(missing.error).toBe('no_release');
    expect(missing.release).toBeNull();

    const invalid = await checkForUpdate({ installed: nativeInstalled, fetchImpl: okFetch({ tag_name: 'nada' }), storage: memoryStorage(), force: true });
    expect(invalid.error).toBe('invalid_data');

    const http = await checkForUpdate({ installed: nativeInstalled, fetchImpl: okFetch({}, 500), storage: memoryStorage(), force: true });
    expect(http.error).toBe('http');
  });

  it('no navegador não considera o APK como atualização instalável', async () => {
    const res = await checkForUpdate({ installed: webInstalled, fetchImpl: okFetch(), storage: memoryStorage(), now: () => 1 });
    expect(res.installed.native).toBe(false);
    expect(res.release?.tag).toBe('v1.0.0-build.12');
  });

  it('tem mensagens amigáveis para os códigos de erro', () => {
    for (const code of ['network', 'rate_limit', 'http', 'no_release', 'invalid_data', 'signature_mismatch', 'not_newer', 'invalid', 'desconhecido']) {
      const msg = updaterErrorMessage(code);
      expect(msg.length).toBeGreaterThan(15);
      expect(msg).not.toContain('undefined');
    }
    expect(updaterErrorMessage('signature_mismatch')).toMatch(/assinatura/i);
  });

  it('mantém tipo ReleaseInfo exportado', () => {
    const r: ReleaseInfo = parseRelease(releasePayload)!;
    expect(r.build).toBeGreaterThan(0);
  });
});
