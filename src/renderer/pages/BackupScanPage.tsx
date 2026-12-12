import React, { useEffect, useId, useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  FolderOpen,
  FolderOutput,
  FolderSearch,
  Layers,
  RefreshCw
} from 'lucide-react';
import {
  AdobeAppId,
  AdobeAppInfo,
  BackupFormat,
  BackupProgress,
  BackupRequest,
  BackupResult,
  BatchBackupResult,
  CategoryId,
  ScanSummary
} from '../../core/types';
import { CategoryCheckCard } from '../components/CategoryCheckCard';
import { ErrorMessage } from '../components/ErrorMessage';
import { useI18n } from '../i18n';
import { formatBytes } from '../utils/format';

export const BackupScanPage: React.FC = () => {
  const { t } = useI18n();
  const versionId = useId();
  const profileId = useId();

  const [apps, setApps] = useState<AdobeAppInfo[]>([]);
  const [selectedApp, setSelectedApp] = useState<AdobeAppId>('premiere');
  const [summary, setSummary] = useState<ScanSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCategories, setSelectedCategories] = useState<Set<CategoryId>>(new Set());
  const [backupFormat, setBackupFormat] = useState<BackupFormat>('folder');
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState<BackupProgress | null>(null);
  const [backupResult, setBackupResult] = useState<BackupResult | null>(null);
  const [batchResult, setBatchResult] = useState<BatchBackupResult | null>(null);
  const [exportError, setExportError] = useState<unknown>(null);

  const applySummary = (data: ScanSummary) => {
    setSummary(data);
    const defaults = new Set<CategoryId>(
      data.categories.filter((c) => c.selectedByDefault).map((c) => c.categoryId)
    );
    setSelectedCategories(defaults);
  };

  const runScan = async (appId: AdobeAppId, version?: string, profileName?: string) => {
    setLoading(true);
    try {
      const data = await window.maeApi.scanApp(appId, version, profileName);
      applySummary(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void (async () => {
      const availableApps = await window.maeApi.listApps();
      setApps(availableApps);
      await runScan('premiere');
    })();
    const unsubscribe = window.maeApi.onBackupProgress((p) => setProgress(p));
    return () => unsubscribe();
  }, []);

  const handleExportBackup = async () => {
    if (!summary || selectedCategories.size === 0) return;
    setExportError(null);
    const destinationDir = await window.maeApi.selectBackupDestination();
    if (!destinationDir) return;

    setExporting(true);
    setBackupResult(null);
    setBatchResult(null);
    setProgress({ phase: 'collecting', current: 0, total: selectedCategories.size });
    try {
      const result = await window.maeApi.runBackup({
        summary,
        selectedCategories: Array.from(selectedCategories),
        format: backupFormat,
        destinationDir
      });
      setBackupResult(result);
    } catch (err) {
      setExportError(err);
    } finally {
      setExporting(false);
    }
  };

  const handleBatchExport = async () => {
    setExportError(null);
    const destinationDir = await window.maeApi.selectBackupDestination();
    if (!destinationDir) return;

    setExporting(true);
    setBackupResult(null);
    setBatchResult(null);
    setProgress({ phase: 'collecting', current: 0, total: apps.length });
    try {
      const requests: BackupRequest[] = [];
      for (const appInfo of apps.filter((a) => a.available)) {
        const appScan = await window.maeApi.scanApp(appInfo.id);
        if (appScan.installations.length === 0) continue;
        const cats = appScan.categories
          .filter((c) => c.selectedByDefault && c.compatibility !== 'inventory-only')
          .map((c) => c.categoryId);
        if (cats.length === 0) continue;
        requests.push({
          summary: appScan,
          selectedCategories: cats,
          format: backupFormat,
          destinationDir
        });
      }
      if (requests.length > 0) {
        const res = await window.maeApi.runBatchBackup({
          requests,
          destinationDir,
          format: backupFormat
        });
        setBatchResult(res);
      }
    } catch (err) {
      setExportError(err);
    } finally {
      setExporting(false);
    }
  };

  const handleManualFolder = async () => {
    const manual = await window.maeApi.selectManualFolder(selectedApp);
    if (manual) {
      applySummary(manual);
    }
  };

  const toggleCategory = (id: CategoryId) => {
    setSelectedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const totals = useMemo(() => {
    if (!summary) return { files: 0, bytes: 0 };
    return summary.categories.reduce(
      (acc, cat) => {
        if (!selectedCategories.has(cat.categoryId)) return acc;
        return {
          files: acc.files + cat.fileCount,
          bytes: acc.bytes + cat.totalBytes
        };
      },
      { files: 0, bytes: 0 }
    );
  }, [summary, selectedCategories]);

  const activeInstallation = summary?.installations.find(
    (i) => i.version === summary.activeVersion
  );
  const activeAppName = apps.find((a) => a.id === selectedApp)?.name ?? 'Adobe';
  const progressPercent =
    progress && progress.total > 0 ? Math.round((progress.current / progress.total) * 100) : 0;

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-6 py-6">
      {/* 1. Escolha o app */}
      <section className="rounded-lg border border-spectrum-border bg-spectrum-surface p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h1 className="flex items-center gap-2 text-sm font-semibold text-spectrum-text-primary">
            <Layers aria-hidden="true" className="size-4 text-spectrum-accent-text" />
            <span>{t.backup.sectionApp}</span>
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                void runScan(selectedApp, summary?.activeVersion, summary?.activeProfile?.name)
              }
              className="inline-flex items-center gap-1.5 rounded-md border border-spectrum-border bg-spectrum-canvas px-3 py-1.5 text-xs font-medium text-spectrum-text-primary hover:border-spectrum-accent"
            >
              <RefreshCw aria-hidden="true" className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
              {t.common.scanAgain}
            </button>
            <button
              type="button"
              onClick={() => void handleManualFolder()}
              className="inline-flex items-center gap-1.5 rounded-md border border-spectrum-border bg-spectrum-canvas px-3 py-1.5 text-xs font-medium text-spectrum-text-primary hover:border-spectrum-accent"
            >
              <FolderSearch aria-hidden="true" className="size-3.5" />
              {t.backup.manualFolder}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {apps.map((app) => (
            <button
              key={app.id}
              type="button"
              disabled={!app.available}
              aria-pressed={selectedApp === app.id}
              onClick={() => {
                setSelectedApp(app.id);
                void runScan(app.id);
              }}
              className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedApp === app.id
                  ? 'border-spectrum-accent bg-spectrum-accent/15 text-spectrum-text-primary'
                  : app.available
                    ? 'border-spectrum-border bg-spectrum-canvas text-spectrum-text-secondary hover:border-spectrum-accent'
                    : 'cursor-not-allowed border-spectrum-border/60 bg-spectrum-canvas/40 text-spectrum-text-muted'
              }`}
            >
              <span>{app.name}</span>
              {!app.available && (
                <span className="rounded bg-spectrum-elevated px-1.5 py-0.5 text-xs">
                  {t.common.soon}
                </span>
              )}
            </button>
          ))}
        </div>
      </section>

      {/* Skeleton de carregamento */}
      {loading ? (
        <section aria-busy="true" className="space-y-3">
          <div className="h-24 animate-pulse rounded-lg border border-spectrum-border bg-spectrum-surface" />
          <div className="h-16 animate-pulse rounded-lg border border-spectrum-border bg-spectrum-surface" />
          <div className="h-16 animate-pulse rounded-lg border border-spectrum-border bg-spectrum-surface" />
        </section>
      ) : summary && summary.installations.length === 0 ? (
        /* Estado vazio */
        <section className="rounded-lg border border-spectrum-border bg-spectrum-surface p-8 text-center">
          <FolderSearch aria-hidden="true" className="mx-auto mb-3 size-10 text-spectrum-text-muted" />
          <h2 className="text-balance text-base font-semibold text-spectrum-text-primary">
            {t.backup.emptyTitle(activeAppName)}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-pretty text-sm text-spectrum-text-secondary">
            {t.backup.emptyBody}
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => void handleManualFolder()}
              className="rounded-md bg-spectrum-accent px-4 py-2 text-sm font-medium text-white hover:bg-spectrum-accent-hover"
            >
              {t.backup.manualFolder}
            </button>
            <button
              type="button"
              onClick={() => void runScan(selectedApp)}
              className="rounded-md border border-spectrum-border bg-spectrum-canvas px-4 py-2 text-sm font-medium text-spectrum-text-primary hover:border-spectrum-accent"
            >
              {t.common.scanAgain}
            </button>
          </div>
        </section>
      ) : (
        summary && (
          <>
            {/* Versão & Perfil */}
            <section className="grid gap-4 rounded-lg border border-spectrum-border bg-spectrum-surface p-4 md:grid-cols-2">
              <div>
                <label
                  htmlFor={versionId}
                  className="mb-1.5 block text-xs font-medium text-spectrum-text-secondary"
                >
                  {t.backup.versionLabel}
                </label>
                <select
                  id={versionId}
                  value={summary.activeVersion || ''}
                  onChange={(e) => void runScan(selectedApp, e.target.value)}
                  className="w-full rounded-md border border-spectrum-border bg-spectrum-canvas px-3 py-2 text-sm text-spectrum-text-primary"
                >
                  {summary.installations.map((inst) => (
                    <option key={inst.version} value={inst.version}>
                      {inst.version} ({t.backup.profileCount(inst.profiles.length)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor={profileId}
                  className="mb-1.5 block text-xs font-medium text-spectrum-text-secondary"
                >
                  {t.backup.profileLabel}
                </label>
                <select
                  id={profileId}
                  value={summary.activeProfile?.name || ''}
                  onChange={(e) =>
                    void runScan(selectedApp, summary.activeVersion, e.target.value)
                  }
                  className="w-full rounded-md border border-spectrum-border bg-spectrum-canvas px-3 py-2 text-sm text-spectrum-text-primary"
                >
                  {(activeInstallation?.profiles || []).map((prof) => (
                    <option key={prof.name} value={prof.name}>
                      {prof.name}
                    </option>
                  ))}
                </select>
              </div>

              {summary.activeProfile && (
                <div className="flex items-center justify-between gap-3 rounded-md border border-spectrum-border bg-spectrum-canvas/70 px-3 py-2 md:col-span-2">
                  <span className="truncate font-mono text-xs text-spectrum-text-secondary">
                    {summary.activeProfile.path}
                  </span>
                  <button
                    type="button"
                    onClick={() => void window.maeApi.openPath(summary.activeProfile!.path)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded border border-spectrum-border px-2.5 py-1 text-xs text-spectrum-text-primary hover:border-spectrum-accent"
                  >
                    <FolderOpen aria-hidden="true" className="size-3.5" />
                    {t.backup.openProfileFolder}
                  </button>
                </div>
              )}
            </section>

            {/* 2. Escolha o que incluir + legenda */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-spectrum-text-primary">
                  {t.backup.sectionItems}
                </h2>
                <span className="text-xs tabular-nums text-spectrum-text-secondary">
                  {t.backup.selectedCount(selectedCategories.size, summary.categories.length)}
                </span>
              </div>

              <div className="rounded-lg border border-spectrum-border bg-spectrum-surface/60 p-3 text-xs text-spectrum-text-secondary">
                <p className="mb-1.5 font-semibold text-spectrum-text-primary">
                  {t.badges.legendTitle}:
                </p>
                <ul className="grid gap-1 md:grid-cols-2">
                  <li>
                    <strong className="text-spectrum-ok-text">{t.badges.compatible}:</strong>{' '}
                    {t.badges.legendCompatible}
                  </li>
                  <li>
                    <strong className="text-spectrum-warn">{t.badges.convert}:</strong>{' '}
                    {t.badges.legendConvert}
                  </li>
                  <li>
                    <strong className="text-spectrum-warn">{t.badges.checkExtensions}:</strong>{' '}
                    {t.badges.legendCheckExtensions}
                  </li>
                  <li>
                    <strong className="text-spectrum-info-text">{t.badges.listOnly}:</strong>{' '}
                    {t.badges.legendListOnly}
                  </li>
                </ul>
              </div>

              <div className="space-y-2.5">
                {summary.categories.map((cat) => (
                  <CategoryCheckCard
                    key={cat.categoryId}
                    category={cat}
                    checked={selectedCategories.has(cat.categoryId)}
                    onToggle={toggleCategory}
                    onOpenPath={(p) => void window.maeApi.openPath(p)}
                  />
                ))}
              </div>
            </section>

            {/* 3. Formato e Exportação */}
            <footer className="space-y-4 rounded-lg border border-spectrum-border bg-spectrum-surface p-4">
              <h2 className="text-sm font-semibold text-spectrum-text-primary">
                {t.backup.sectionExport}
              </h2>

              <div className="flex flex-wrap items-end justify-between gap-4">
                <fieldset className="space-y-2">
                  <legend className="text-xs font-medium text-spectrum-text-secondary">
                    {t.backup.formatLegend}
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      aria-pressed={backupFormat === 'folder'}
                      onClick={() => setBackupFormat('folder')}
                      className={`flex flex-col items-start rounded-md border px-3 py-2 text-left text-xs ${
                        backupFormat === 'folder'
                          ? 'border-spectrum-accent bg-spectrum-accent/15 text-spectrum-text-primary'
                          : 'border-spectrum-border bg-spectrum-canvas text-spectrum-text-secondary'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <FolderOutput aria-hidden="true" className="size-3.5" />
                        {t.backup.formatFolder}
                      </span>
                      <span className="mt-0.5 text-spectrum-text-muted">
                        {t.backup.formatFolderHint}
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={backupFormat === 'archive'}
                      onClick={() => setBackupFormat('archive')}
                      className={`flex flex-col items-start rounded-md border px-3 py-2 text-left text-xs ${
                        backupFormat === 'archive'
                          ? 'border-spectrum-accent bg-spectrum-accent/15 text-spectrum-text-primary'
                          : 'border-spectrum-border bg-spectrum-canvas text-spectrum-text-secondary'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <Archive aria-hidden="true" className="size-3.5" />
                        {t.backup.formatArchive}
                      </span>
                      <span className="mt-0.5 text-spectrum-text-muted">
                        {t.backup.formatArchiveHint}
                      </span>
                    </button>
                  </div>
                </fieldset>

                <div className="flex flex-col items-end gap-1.5">
                  <div className="text-xs tabular-nums text-spectrum-text-secondary">
                    {t.backup.total}:{' '}
                    <strong className="text-spectrum-text-primary">
                      {t.common.files(totals.files)} ({formatBytes(totals.bytes)})
                    </strong>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={exporting}
                      onClick={() => void handleBatchExport()}
                      className="rounded-md border border-spectrum-border px-4 py-2.5 text-sm font-medium text-spectrum-text-primary transition-colors hover:border-spectrum-accent disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {t.backup.exportAll}
                    </button>
                    <button
                      type="button"
                      disabled={exporting || selectedCategories.size === 0}
                      onClick={() => void handleExportBackup()}
                      className="rounded-md bg-spectrum-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-spectrum-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {exporting ? t.backup.exporting : t.backup.export}
                    </button>
                  </div>
                  {selectedCategories.size === 0 && (
                    <p className="text-xs text-spectrum-text-muted">{t.backup.needItem}</p>
                  )}
                </div>
              </div>

              {exporting && progress && (
                <div className="space-y-1.5 rounded-md border border-spectrum-border bg-spectrum-canvas p-3 text-xs">
                  <div className="flex justify-between tabular-nums text-spectrum-text-secondary">
                    <span>
                      {progress.phase === 'hashing'
                        ? t.backup.phaseHashing
                        : progress.phase === 'writing'
                          ? t.backup.phaseWriting
                          : t.backup.phaseCollecting}
                    </span>
                    <span>
                      {progress.current}/{progress.total}
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={t.backup.progressAria}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progressPercent}
                    className="h-1.5 w-full overflow-hidden rounded-full bg-spectrum-elevated"
                  >
                    <div
                      className="h-full bg-spectrum-accent transition-all"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>
              )}

              {exportError !== null && (
                <ErrorMessage title={t.backup.errorTitle} error={exportError} />
              )}

              {batchResult && (
                <div
                  role="status"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-spectrum-ok/40 bg-spectrum-ok-bg p-3 text-xs"
                >
                  <div className="flex items-start gap-2.5 text-spectrum-text-primary">
                    <CheckCircle2
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 text-spectrum-ok-text"
                    />
                    <div>
                      <p className="font-semibold">{t.backup.batchSuccessTitle}</p>
                      <p className="tabular-nums text-spectrum-text-secondary">
                        {t.backup.batchSuccessBody(
                          batchResult.results.length,
                          batchResult.totalFiles,
                          formatBytes(batchResult.totalBytes)
                        )}
                      </p>
                      <p className="mt-0.5 font-mono text-spectrum-text-muted">
                        {batchResult.batchDir}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void window.maeApi.openPath(batchResult.batchDir)}
                    className="rounded border border-spectrum-ok/50 px-3 py-1.5 font-medium text-spectrum-text-primary hover:bg-spectrum-ok/20"
                  >
                    {t.common.openDestination}
                  </button>
                </div>
              )}

              {backupResult && (
                <div
                  role="status"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-spectrum-ok/40 bg-spectrum-ok-bg p-3 text-xs"
                >
                  <div className="flex items-start gap-2 text-spectrum-text-primary">
                    <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-spectrum-ok-text" />
                    <div className="space-y-0.5">
                      <p className="font-semibold">
                        {t.backup.successTitle}{' '}
                        <span className="font-normal tabular-nums">
                          {t.backup.successBody(
                            t.common.files(backupResult.totalFiles),
                            formatBytes(backupResult.totalBytes)
                          )}
                        </span>
                      </p>
                      <p className="font-mono text-xs text-spectrum-text-secondary">
                        {backupResult.outputPath}
                      </p>
                      <p className="text-spectrum-text-secondary">{t.backup.successTip}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void window.maeApi.openPath(backupResult.outputPath)}
                    className="inline-flex items-center gap-1.5 rounded border border-spectrum-ok/50 px-3 py-1.5 text-xs font-medium text-spectrum-text-primary hover:bg-spectrum-ok/20"
                  >
                    <FolderOpen aria-hidden="true" className="size-3.5" />
                    {t.common.openDestination}
                  </button>
                </div>
              )}
            </footer>
          </>
        )
      )}
    </main>
  );
};
