import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Check, Download, ExternalLink, Info, RefreshCw, Shield, Smartphone } from 'lucide-react';
import {
  RELEASES_PAGE,
  checkForUpdate,
  downloadAndInstall,
  getInstalledInfo,
  openInstallPermission,
  updaterErrorMessage,
  type DownloadProgress,
  type InstalledInfo,
  type ReleaseInfo,
  type UpdateCheck,
} from '../lib/updater';

function formatBytes(n: number | null): string {
  if (!n || n <= 0) return '';
  const mb = n / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

function formatDate(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
}

const NOTES_LIMIT = 900;

export function UpdatePanel() {
  const [installed, setInstalled] = useState<InstalledInfo | null>(null);
  const [check, setCheck] = useState<UpdateCheck | null>(null);
  const [checking, setChecking] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [progress, setProgress] = useState<DownloadProgress | null>(null);
  const [permissionNeeded, setPermissionNeeded] = useState(false);
  const [installMsg, setInstallMsg] = useState<{ kind: 'ok' | 'warn' | 'error'; text: string } | null>(null);
  const [showAllNotes, setShowAllNotes] = useState(false);
  const alive = useRef(true);

  const runCheck = useCallback(async (force: boolean, info?: InstalledInfo) => {
    setChecking(true);
    try {
      const base = info ?? (await getInstalledInfo());
      if (!alive.current) return;
      setInstalled(base);
      const res = await checkForUpdate({ force, installed: base });
      if (!alive.current) return;
      setCheck(res);
      if (res.installed) setInstalled(res.installed);
    } finally {
      if (alive.current) setChecking(false);
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    void runCheck(false);
    return () => {
      alive.current = false;
    };
  }, [runCheck]);

  // Ao voltar da tela de permissões do Android, reconsulta se já pode instalar.
  useEffect(() => {
    if (!permissionNeeded) return;
    const onFocus = async () => {
      const info = await getInstalledInfo();
      if (!alive.current) return;
      setInstalled(info);
      if (info.canInstall) setPermissionNeeded(false);
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [permissionNeeded]);

  const release: ReleaseInfo | null = check?.release ?? null;
  const native = installed?.native ?? false;
  const hasUpdate = !!check?.ok && check.hasUpdate && native;
  const errorText = check && !check.ok && check.error ? updaterErrorMessage(check.error) : '';

  const onInstall = async () => {
    if (!release || !release.apkUrl || installing) return;
    setInstalling(true);
    setInstallMsg(null);
    setProgress({ progress: 0, received: 0, total: 0 });
    try {
      const res = await downloadAndInstall(release, {
        onProgress: (p) => {
          if (alive.current) setProgress(p);
        },
      });
      if (!alive.current) return;
      if (res.status === 'permission') {
        setPermissionNeeded(true);
        setInstallMsg({
          kind: 'warn',
          text: 'O Android precisa da sua permissão para instalar apps desconhecidos a partir do Garagem Up.',
        });
      } else {
        setPermissionNeeded(false);
        setInstallMsg({
          kind: 'ok',
          text: 'Download concluído e verificado. Siga as instruções do Android para instalar a nova versão.',
        });
      }
    } catch (err) {
      if (!alive.current) return;
      const code = (err as { code?: string })?.code ?? 'unknown';
      setInstallMsg({ kind: 'error', text: updaterErrorMessage(code) });
    } finally {
      if (alive.current) {
        setInstalling(false);
        setProgress(null);
      }
    }
  };

  const onPermission = async () => {
    const opened = await openInstallPermission();
    if (!opened) {
      setInstallMsg({
        kind: 'error',
        text: updaterErrorMessage('settings_failed'),
      });
    }
  };

  const installedLabel = installed ? `${installed.versionName}${installed.native ? ` (build ${installed.versionCode})` : ''}` : '…';
  const notes = release?.notes ?? '';
  const notesShown = showAllNotes || notes.length <= NOTES_LIMIT ? notes : `${notes.slice(0, NOTES_LIMIT).trimEnd()}…`;

  return (
    <section className="settings-section update-section" aria-labelledby="updates-title">
      <div className="section-head">
        <div>
          <div className="eyebrow">Direto das releases do GitHub</div>
          <h2 className="section-title" id="updates-title">
            Atualizações
          </h2>
        </div>
        <RefreshCw size={18} className={checking ? 'muted spin' : 'muted'} />
      </div>

      <div className="card update-card">
        <div className="update-head">
          <span className="setting-icon update-icon">
            <Smartphone size={18} />
          </span>
          <div className="setting-copy">
            <strong>Garagem Up {installedLabel}</strong>
            <span>
              {installed
                ? installed.native
                  ? `Instalado neste aparelho · build ${installed.versionCode}`
                  : 'Versão web (PWA) — atualizada automaticamente pelo navegador'
                : 'Lendo a versão instalada…'}
            </span>
          </div>
          {check?.ok && native && (
            <span className={`pill ${hasUpdate ? 'pill-accent' : 'pill-done'}`}>
              {hasUpdate ? 'Nova versão' : 'Em dia'}
            </span>
          )}
        </div>

        {checking && !check && (
          <div className="update-status">
            <RefreshCw size={15} className="spin" />
            <span>Verificando a versão mais recente no GitHub…</span>
          </div>
        )}

        {errorText && (
          <div className="notice notice-warn update-notice" role="status">
            <AlertTriangle size={17} />
            <p>
              {errorText}
              {check?.release ? ` Última versão conhecida: ${check.release.tag}.` : ''}
            </p>
          </div>
        )}

        {native && check?.ok && !hasUpdate && (
          <div className="notice notice-soft update-notice" role="status">
            <Check size={17} />
            <p>
              Você está na versão mais recente
              {release ? ` (${release.tag})` : ''}. Quando uma nova versão for publicada no GitHub, ela aparece aqui.
            </p>
          </div>
        )}

        {release && check?.ok && (native ? hasUpdate : true) && (
          <div className="update-release">
            <div className="update-release-head">
              <div>
                <strong className="update-tag">{release.tag}</strong>
                <span className="update-meta">
                  {[formatDate(release.publishedAt), formatBytes(release.size)].filter(Boolean).join(' · ')}
                </span>
              </div>
              <span className="pill pill-accent">{native ? 'Disponível' : 'Publicada'}</span>
            </div>
            {notesShown && (
              <div className="update-notes">
                <p>{notesShown}</p>
                {notes.length > NOTES_LIMIT && (
                  <button type="button" className="update-link" onClick={() => setShowAllNotes((v) => !v)}>
                    {showAllNotes ? 'Mostrar menos' : 'Ler tudo'}
                  </button>
                )}
              </div>
            )}

            {native && progress && (
              <div className="update-progress" aria-live="polite">
                <div className="progress-track update-track">
                  <div
                    className="progress-fill tone-accent"
                    style={{ width: `${installing && progress.progress >= 100 ? 100 : progress.progress}%` }}
                  />
                </div>
                <span className="update-progress-label">
                  {progress.progress >= 100
                    ? 'Download concluído · verificando assinatura…'
                    : progress.total > 0
                      ? `Baixando… ${progress.progress}% (${formatBytes(progress.received)} de ${formatBytes(progress.total)})`
                      : `Baixando… ${formatBytes(progress.received)}`}
                </span>
              </div>
            )}

            {native && installMsg && (
              <div
                className={`notice update-notice ${installMsg.kind === 'warn' ? 'notice-warn' : installMsg.kind === 'error' ? 'notice-warn' : 'notice-soft'}`}
                role="status"
              >
                {installMsg.kind === 'ok' ? <Check size={17} /> : <AlertTriangle size={17} />}
                <p>{installMsg.text}</p>
              </div>
            )}

            {native && (permissionNeeded || (installed && !installed.canInstall)) && (
              <div className="notice notice-warn update-notice">
                <Shield size={17} />
                <p>
                  Permita “instalar apps desconhecidos” para o Garagem Up nas configurações do Android e volte para
                  concluir a instalação.
                </p>
              </div>
            )}

            {native && (
            <div className="update-actions">
              <button
                type="button"
                className="btn btn-primary update-btn"
                onClick={onInstall}
                disabled={installing || !release.apkUrl}
              >
                {installing ? <RefreshCw size={17} className="spin" /> : <Download size={17} />}
                {installing
                  ? progress && progress.progress >= 100
                    ? 'Verificando…'
                    : 'Baixando…'
                  : permissionNeeded || (installed && !installed.canInstall)
                    ? 'Já permiti · instalar'
                    : 'Baixar e instalar'}
              </button>
              {(permissionNeeded || (installed && !installed.canInstall)) && (
                <button type="button" className="btn btn-secondary update-btn" onClick={onPermission} disabled={installing}>
                  <Shield size={17} />
                  Liberar permissão
                </button>
              )}
            </div>
            )}
            {native && !release.apkUrl && (
              <div className="notice notice-warn update-notice">
                <AlertTriangle size={17} />
                <p>A release mais recente ainda não tem um APK anexado. Baixe manualmente pela página de releases.</p>
              </div>
            )}
          </div>
        )}

        {!native && installed && (
          <div className="notice notice-soft update-notice">
            <Info size={17} />
            <p>
              No navegador o app se atualiza sozinho ao recarregar. Para atualizar de dentro do próprio app, instale o
              APK do Android.
              {check?.ok && release ? ` Última versão publicada: ${release.tag}.` : ''}
            </p>
          </div>
        )}

        <div className="update-actions update-actions-foot">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => void runCheck(true)}
            disabled={checking || installing}
          >
            <RefreshCw size={15} className={checking ? 'spin' : ''} />
            {checking ? 'Verificando…' : 'Verificar atualizações'}
          </button>
          <a className="update-link update-ext" href={RELEASES_PAGE} target="_blank" rel="noreferrer">
            Ver no GitHub <ExternalLink size={13} />
          </a>
        </div>

        {installed?.native && (
          <p className="update-hint">
            O APK é baixado do GitHub e conferido pelo Android: só instala se a assinatura for a mesma deste app.
          </p>
        )}
      </div>
    </section>
  );
}
