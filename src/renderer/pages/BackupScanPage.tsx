import React, { useEffect, useId, useMemo, useState } from 'react';
import {
  FolderOpen,
  FolderSearch,
  Layers,
  RefreshCw,
  Trash2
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
  Platform,
  ScanSummary
} from '../../core/types';
import { BackupExportModal, ExportModalMode } from '../components/BackupExportModal';
import { CategoryCheckCard } from '../components/CategoryCheckCard';
import { CategoryDetailModal } from '../components/CategoryDetailModal';
import { useI18n } from '../i18n';
import { formatBytes } from '../utils/format';

export type TargetOsOption = Platform | 'both';

interface BackupDraft {
  appId: AdobeAppId;
  selectedCategories: CategoryId[];
  excludedPaths: string[];
  format: BackupFormat;
  targetOs: TargetOsOption;
}

interface BackupSelectionPreset {
  id: string;
  name: string;
  appId: AdobeAppId;
  selectedCategories: CategoryId[];
  excludedPaths: string[];
  format: BackupFormat;
  targetOs: TargetOsOption;
}

const DRAFT_STORAGE_KEY = 'mae:backup-draft-v1';
const PRESETS_STORAGE_KEY = 'mae:backup-presets-v1';

function readStoredPresets(): BackupSelectionPreset[] {
  try {
    const raw = localStorage.getItem(PRESETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BackupSelectionPreset[]) : [];
  } catch {
    return [];
  }
}

function readStoredDraft(appId: AdobeAppId): BackupDraft | null {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Record<AdobeAppId, BackupDraft>>;
    return parsed[appId] || null;
  } catch {
    return null;
  }
}

function writeStoredDraft(appId: AdobeAppId, draft: BackupDraft): void {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<Record<AdobeAppId, BackupDraft>>) : {};
    parsed[appId] = draft;
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(parsed));
  } catch {
    // Ignora quota/storage indisponível
  }
}

export const BackupScanPage: React.FC = () => {
  const { t, lang } = useI18n();
  const versionId = useId();
  const profileId = useId();

  const [apps, setApps] = useState<AdobeAppInfo[]>([]);
  const [selectedApp, setSelectedApp] = useState<AdobeAppId>('premiere');
  const [summary, setSummary] = useState<ScanSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCategories, setSelectedCategories] = useState<Set<CategoryId>>(new Set());
  const [excludedPaths, setExcludedPaths] = useState<Set<string>>(new Set());
  const [inspectedIndex, setInspectedIndex] = useState<number | null>(null);
  const [backupFormat, setBackupFormat] = useState<BackupFormat>('folder');
  const [targetOs, setTargetOs] = useState<TargetOsOption | null>(null);
  const [presets, setPresets] = useState<BackupSelectionPreset[]>(() => readStoredPresets());
  const [activePresetId, setActivePresetId] = useState<string>('');

  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportModalMode, setExportModalMode] = useState<ExportModalMode>('single');
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState<BackupProgress | null>(null);
  const [backupResult, setBackupResult] = useState<BackupResult | null>(null);
  const [batchResult, setBatchResult] = useState<BatchBackupResult | null>(null);
  const [exportError, setExportError] = useState<unknown>(null);

  const applySummary = (data: ScanSummary) => {
    setSummary(data);
    setInspectedIndex(null);
    const draft = readStoredDraft(data.appId);
    if (draft) {
      const validCats = new Set(data.categories.map((c) => c.categoryId));
      setSelectedCategories(new Set(draft.selectedCategories.filter((c) => validCats.has(c))));
      setExcludedPaths(new Set(draft.excludedPaths));
      setBackupFormat(draft.format);
      setTargetOs(draft.targetOs);
    } else {
      setExcludedPaths(new Set());
      setTargetOs((prev) => prev ?? 'both');
      setSelectedCategories(new Set());
    }
    setActivePresetId('');
  };

  useEffect(() => {
    if (!summary || !targetOs) return;
    writeStoredDraft(summary.appId, {
      appId: summary.appId,
      selectedCategories: Array.from(selectedCategories),
      excludedPaths: Array.from(excludedPaths),
      format: backupFormat,
      targetOs
    });
  }, [summary, selectedCategories, excludedPaths, backupFormat, targetOs]);

  const handleSavePreset = (name: string) => {
    if (!summary || !targetOs) return;
    const nextPreset: BackupSelectionPreset = {
      id: `${Date.now()}`,
      name,
      appId: summary.appId,
      selectedCategories: Array.from(selectedCategories),
      excludedPaths: Array.from(excludedPaths),
      format: backupFormat,
      targetOs
    };
    setPresets((prev) => {
      const filtered = prev.filter(
        (p) => !(p.appId === summary.appId && p.name.toLowerCase() === name.toLowerCase())
      );
      const updated = [nextPreset, ...filtered];
      try {
        localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignora erro de storage
      }
      return updated;
    });
    setActivePresetId(nextPreset.id);
  };

  const handleApplyPreset = (presetId: string) => {
    setActivePresetId(presetId);
    const preset = presets.find((p) => p.id === presetId);
    if (!preset || !summary) return;
    const validCats = new Set(summary.categories.map((c) => c.categoryId));
    setSelectedCategories(new Set(preset.selectedCategories.filter((c) => validCats.has(c))));
    setExcludedPaths(new Set(preset.excludedPaths));
    setBackupFormat(preset.format);
    setTargetOs(preset.targetOs);
  };

  const handleDeletePreset = (presetId: string) => {
    setPresets((prev) => {
      const updated = prev.filter((p) => p.id !== presetId);
      try {
        localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignora erro de storage
      }
      return updated;
    });
    if (activePresetId === presetId) setActivePresetId('');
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
        excludedPaths: Array.from(excludedPaths),
        format: backupFormat,
        destinationDir,
        lang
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
          destinationDir,
          lang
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

  const toggleEntryExcluded = (entryPath: string) => {
    setExcludedPaths((prev) => {
      const next = new Set(prev);
      if (next.has(entryPath)) next.delete(entryPath);
      else next.add(entryPath);
      return next;
    });
  };

  const setEntriesExcluded = (paths: string[], exclude: boolean) => {
    setExcludedPaths((prev) => {
      const next = new Set(prev);
      for (const p of paths) {
        if (exclude) next.add(p);
        else next.delete(p);
      }
      return next;
    });
  };

  const totals = useMemo(() => {
    if (!summary) return { files: 0, bytes: 0 };
    return summary.categories.reduce(
      (acc, cat) => {
        if (!selectedCategories.has(cat.categoryId)) return acc;
        const excludedBytes = (cat.entries || []).reduce(
          (sum, e) => (excludedPaths.has(e.path) ? sum + e.size : sum),
          0
        );
        return {
          files: acc.files + cat.fileCount,
          bytes: acc.bytes + Math.max(0, cat.totalBytes - excludedBytes)
        };
      },
      { files: 0, bytes: 0 }
    );
  }, [summary, selectedCategories, excludedPaths]);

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

              <div className="flex items-center gap-1.5">
                <span className="shrink-0 text-xs font-medium text-spectrum-text-secondary">
                  {t.backup.targetOsLabel}:
                </span>
                <div
                  role="group"
                  aria-label={t.backup.targetOsLabel}
                  className="inline-flex items-center rounded-md border border-spectrum-border bg-spectrum-canvas p-0.5 text-xs"
                >
                  {(['darwin', 'win32', 'both'] as const).map((os) => (
                    <button
                      key={os}
                      type="button"
                      aria-pressed={targetOs === os}
                      onClick={() => setTargetOs(os)}
                      className={`rounded px-2 py-0.5 font-medium transition-colors ${
                        targetOs === os
                          ? 'bg-spectrum-accent text-white'
                          : 'text-spectrum-text-secondary hover:text-spectrum-text-primary'
                      }`}
                    >
                      {os === 'darwin' ? 'macOS' : os === 'win32' ? 'Windows' : t.backup.targetBoth}
                    </button>
                  ))}
                </div>
              </div>

              {summary.activeProfile && (
                <div className="ml-auto flex min-w-0 max-w-xs items-center gap-1.5 rounded-md border border-spectrum-border bg-spectrum-canvas/70 px-2 py-1">
                  <span
                    className="truncate font-mono text-[11px] text-spectrum-text-secondary"
                    title={summary.activeProfile.path}
                  >
                    {summary.activeProfile.path}
                  </span>
                  <button
                    type="button"
                    onClick={() => void window.maeApi.openPath(summary.activeProfile!.path)}
                    aria-label={t.backup.openProfileFolder}
                    title={t.backup.openProfileFolder}
                    className="inline-flex shrink-0 items-center justify-center rounded border border-spectrum-border p-1 text-spectrum-text-primary hover:border-spectrum-accent"
                  >
                    <FolderOpen aria-hidden="true" className="size-3.5" />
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
            /* 2. Escolha o que incluir (Grid 3 colunas) */
            <section className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-sm font-semibold text-spectrum-text-primary">
                    {t.backup.sectionItems}
                  </h2>

                  {presets.filter((p) => p.appId === selectedApp).length > 0 && (
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="text-spectrum-text-muted">{t.backup.presetLabel}:</span>
                      <select
                        aria-label={t.backup.presetLabel}
                        value={activePresetId}
                        onChange={(e) => handleApplyPreset(e.target.value)}
                        className="rounded-md border border-spectrum-border bg-spectrum-surface px-2 py-0.5 text-xs text-spectrum-text-primary"
                      >
                        <option value="">{t.backup.presetNone}</option>
                        {presets
                          .filter((p) => p.appId === selectedApp)
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                      </select>
                      {activePresetId && (
                        <button
                          type="button"
                          onClick={() => handleDeletePreset(activePresetId)}
                          title={t.backup.deletePreset}
                          aria-label={t.backup.deletePreset}
                          className="rounded p-1 text-spectrum-text-muted hover:bg-spectrum-elevated hover:text-spectrum-danger-text"
                        >
                          <Trash2 aria-hidden="true" className="size-3.5" />
                        </button>
                      )}
                    </div>
                  )}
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

              <div className="grid grid-cols-1 items-start gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {summary.categories.map((cat, idx) => (
                  <CategoryCheckCard
                    key={cat.categoryId}
                    category={cat}
                    checked={selectedCategories.has(cat.categoryId)}
                    compatibilityOverride={
                      targetOs === summary.platform ? 'portable' : undefined
                    }
                    onToggle={toggleCategory}
                    onInspect={() => setInspectedIndex(idx)}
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

      {/* Painel centralizado de detalhes da categoria (navegável com setas) */}
      {summary && (
        <CategoryDetailModal
          categories={summary.categories}
          activeIndex={inspectedIndex}
          selectedCategories={selectedCategories}
          excludedPaths={excludedPaths}
          sameOs={targetOs === summary.platform}
          onSelectIndex={setInspectedIndex}
          onToggleCategory={toggleCategory}
          onToggleEntry={toggleEntryExcluded}
          onSetEntriesExcluded={setEntriesExcluded}
          onOpenPath={(p) => void window.maeApi.openPath(p)}
        />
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
        onSavePreset={handleSavePreset}
      />
    </>
  );
};
