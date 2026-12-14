import React, { useEffect, useId, useMemo, useState } from 'react';
import {
  FolderOpen,
  FolderSearch,
  HelpCircle,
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
import { BackupExportModal, ExportModalMode } from '../components/BackupExportModal';
import { CategoryCheckCard } from '../components/CategoryCheckCard';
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
  const [legendOpen, setLegendOpen] = useState(false);

  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportModalMode, setExportModalMode] = useState<ExportModalMode>('single');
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

  const openExportModal = (mode: ExportModalMode) => {
    setExportModalMode(mode);
    setBackupResult(null);
    setBatchResult(null);
    setExportError(null);
    setProgress(null);
    setExportModalOpen(true);
  };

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

  const selectAllCategories = () => {
    if (!summary) return;
    setSelectedCategories(new Set(summary.categories.map((c) => c.categoryId)));
  };

  const clearCategories = () => {
    setSelectedCategories(new Set());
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

  return (
    <>
      <main className="mx-auto max-w-6xl space-y-4 px-5 pb-24 pt-4">
        {/* 1. App + Versão + Perfil super compacto */}
        <section className="space-y-2 rounded-lg border border-spectrum-border bg-spectrum-surface p-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <h1 className="mr-1 flex items-center gap-1.5 text-xs font-semibold text-spectrum-text-primary">
                <Layers aria-hidden="true" className="size-3.5 text-spectrum-accent-text" />
                <span className="sr-only">{t.backup.sectionApp}</span>
              </h1>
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
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                    selectedApp === app.id
                      ? 'border-spectrum-accent bg-spectrum-accent/15 text-spectrum-text-primary'
                      : app.available
                        ? 'border-spectrum-border bg-spectrum-canvas text-spectrum-text-secondary hover:border-spectrum-accent'
                        : 'cursor-not-allowed border-spectrum-border/60 bg-spectrum-canvas/40 text-spectrum-text-muted'
                  }`}
                >
                  <span>{app.name.replace(/^Adobe\s+/i, '')}</span>
                  {!app.available && (
                    <span className="rounded bg-spectrum-elevated px-1 py-0.5 text-[10px]">
                      {t.common.soon}
                    </span>
                  )}
                </button>
              ))}
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  void runScan(selectedApp, summary?.activeVersion, summary?.activeProfile?.name)
                }
                title={t.common.scanAgain}
                className="inline-flex items-center gap-1.5 rounded-md border border-spectrum-border bg-spectrum-canvas px-2.5 py-1 text-xs font-medium text-spectrum-text-primary hover:border-spectrum-accent"
              >
                <RefreshCw
                  aria-hidden="true"
                  className={`size-3.5 ${loading ? 'animate-spin' : ''}`}
                />
                {t.common.scanAgain}
              </button>
              <button
                type="button"
                onClick={() => void handleManualFolder()}
                title={t.backup.manualFolder}
                className="inline-flex items-center gap-1.5 rounded-md border border-spectrum-border bg-spectrum-canvas px-2.5 py-1 text-xs font-medium text-spectrum-text-primary hover:border-spectrum-accent"
              >
                <FolderSearch aria-hidden="true" className="size-3.5" />
                {t.backup.manualFolder}
              </button>
            </div>
          </div>

          {!loading && summary && summary.installations.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 border-t border-spectrum-border/70 pt-2">
              <div className="flex items-center gap-1.5">
                <label
                  htmlFor={versionId}
                  className="shrink-0 text-xs font-medium text-spectrum-text-secondary"
                >
                  {t.backup.versionLabel}:
                </label>
                <select
                  id={versionId}
                  value={summary.activeVersion || ''}
                  onChange={(e) => void runScan(selectedApp, e.target.value)}
                  className="rounded-md border border-spectrum-border bg-spectrum-canvas px-2 py-1 text-xs text-spectrum-text-primary"
                >
                  {summary.installations.map((inst) => (
                    <option key={inst.version} value={inst.version}>
                      {inst.version} ({t.backup.profileCount(inst.profiles.length)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <label
                  htmlFor={profileId}
                  className="shrink-0 text-xs font-medium text-spectrum-text-secondary"
                >
                  {t.backup.profileLabel}:
                </label>
                <select
                  id={profileId}
                  value={summary.activeProfile?.name || ''}
                  onChange={(e) =>
                    void runScan(selectedApp, summary.activeVersion, e.target.value)
                  }
                  className="rounded-md border border-spectrum-border bg-spectrum-canvas px-2 py-1 text-xs text-spectrum-text-primary"
                >
                  {(activeInstallation?.profiles || []).map((prof) => (
                    <option key={prof.name} value={prof.name}>
                      {prof.name}
                    </option>
                  ))}
                </select>
              </div>

              {summary.activeProfile && (
                <div className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-md border border-spectrum-border bg-spectrum-canvas/70 px-2 py-1">
                  <span
                    className="truncate font-mono text-[11px] text-spectrum-text-secondary"
                    title={summary.activeProfile.path}
                  >
                    {summary.activeProfile.path}
                  </span>
                  <button
                    type="button"
                    onClick={() => void window.maeApi.openPath(summary.activeProfile!.path)}
                    title={t.backup.openProfileFolder}
                    className="inline-flex shrink-0 items-center gap-1 rounded border border-spectrum-border px-2 py-0.5 text-[11px] text-spectrum-text-primary hover:border-spectrum-accent"
                  >
                    <FolderOpen aria-hidden="true" className="size-3" />
                    {t.common.openFolder}
                  </button>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Skeleton de carregamento */}
        {loading ? (
          <section aria-busy="true" className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-28 animate-pulse rounded-lg border border-spectrum-border bg-spectrum-surface"
              />
            ))}
          </section>
        ) : summary && summary.installations.length === 0 ? (
          /* Estado vazio */
          <section className="rounded-lg border border-spectrum-border bg-spectrum-surface p-8 text-center">
            <FolderSearch
              aria-hidden="true"
              className="mx-auto mb-3 size-10 text-spectrum-text-muted"
            />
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
            /* 2. Escolha o que incluir (Grid 3 colunas + legenda recolhível) */
            <section className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-sm font-semibold text-spectrum-text-primary">
                    {t.backup.sectionItems}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setLegendOpen((prev) => !prev)}
                    aria-expanded={legendOpen}
                    className="inline-flex items-center gap-1 rounded-md border border-spectrum-border bg-spectrum-surface px-2 py-0.5 text-xs text-spectrum-text-secondary transition-colors hover:border-spectrum-accent hover:text-spectrum-text-primary"
                  >
                    <HelpCircle aria-hidden="true" className="size-3.5" />
                    {t.backup.legendToggle}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={selectAllCategories}
                    className="text-spectrum-accent-text hover:underline"
                  >
                    {t.backup.selectAll}
                  </button>
                  <span className="text-spectrum-border">|</span>
                  <button
                    type="button"
                    onClick={clearCategories}
                    className="text-spectrum-text-secondary hover:text-spectrum-text-primary hover:underline"
                  >
                    {t.backup.clearSelection}
                  </button>
                  <span className="ml-1 tabular-nums text-spectrum-text-secondary">
                    {t.backup.selectedCount(selectedCategories.size, summary.categories.length)}
                  </span>
                </div>
              </div>

              {legendOpen && (
                <div className="rounded-lg border border-spectrum-border bg-spectrum-surface/80 p-3 text-xs text-spectrum-text-secondary">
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
              )}

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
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
          )
        )}
      </main>

      {/* Barra fixa inferior de resumo e exportação */}
      {!loading && summary && summary.installations.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-spectrum-border bg-spectrum-surface/95 backdrop-blur">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3">
            <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums text-spectrum-text-secondary">
              {selectedCategories.size === 0 ? (
                <span className="text-spectrum-text-muted">{t.backup.needItem}</span>
              ) : (
                <>
                  <span>
                    {t.backup.selectedCount(selectedCategories.size, summary.categories.length)}
                  </span>
                  <span className="text-spectrum-border">•</span>
                  <span>
                    {t.backup.total}:{' '}
                    <strong className="text-spectrum-text-primary">
                      {t.common.files(totals.files)} ({formatBytes(totals.bytes)})
                    </strong>
                  </span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={exporting}
                onClick={() => openExportModal('batch')}
                className="rounded-md border border-spectrum-border bg-spectrum-canvas px-3.5 py-2 text-xs font-medium text-spectrum-text-primary transition-colors hover:border-spectrum-accent disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t.backup.exportAll}
              </button>
              <button
                type="button"
                disabled={exporting || selectedCategories.size === 0}
                onClick={() => openExportModal('single')}
                className="rounded-md bg-spectrum-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-spectrum-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t.backup.export}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Passo 3: Painel centralizado de formato, progresso e resultado */}
      <BackupExportModal
        open={exportModalOpen}
        mode={exportModalMode}
        appName={activeAppName}
        selectedCount={selectedCategories.size}
        totalFiles={totals.files}
        totalBytes={totals.bytes}
        backupFormat={backupFormat}
        onFormatChange={setBackupFormat}
        exporting={exporting}
        progress={progress}
        backupResult={backupResult}
        batchResult={batchResult}
        exportError={exportError}
        onStartExport={() =>
          void (exportModalMode === 'batch' ? handleBatchExport() : handleExportBackup())
        }
        onClose={() => setExportModalOpen(false)}
        onOpenDestination={(targetPath) => void window.maeApi.openPath(targetPath)}
      />
    </>
  );
};
