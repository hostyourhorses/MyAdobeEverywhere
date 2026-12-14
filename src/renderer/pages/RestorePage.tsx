import React, { useEffect, useId, useMemo, useState } from 'react';
import { CheckCircle2, FileArchive, FolderOpen, Loader2, Play } from 'lucide-react';
import type { RunningAdobeProcess } from '../../core/systemTools';
import type {
  AppInstallation,
  CategoryEntryItem,
  CategoryId,
  CategoryScanResult,
  LoadedBackup,
  RestoreActionKind,
  RestorePlan,
  RestoreProgress,
  RestoreResult
} from '../../core/types';
import { CategoryCheckCard } from '../components/CategoryCheckCard';
import { CategoryDetailModal } from '../components/CategoryDetailModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ErrorMessage } from '../components/ErrorMessage';
import { OpenAppsBanner } from '../components/OpenAppsBanner';
import { Stepper } from '../components/Stepper';
import { useI18n } from '../i18n';
import { osName } from '../utils/format';

const CUSTOM_VALUE = '__custom__';

const ACTION_ORDER: RestoreActionKind[] = [
  'copy-direct',
  'convert',
  'create-dir',
  'skip-existing',
  'inventory-only'
];

interface RestorePageProps {
  initialSourcePath?: string | null;
  onConsumedInitialSource?: () => void;
}

export const RestorePage: React.FC<RestorePageProps> = ({
  initialSourcePath,
  onConsumedInitialSource
}) => {
  const { t } = useI18n();
  const versionSelectId = useId();
  const customVersionId = useId();
  const profileSelectId = useId();
  const customProfileId = useId();

  const [loaded, setLoaded] = useState<LoadedBackup | null>(null);
  const [loadingSource, setLoadingSource] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [applyError, setApplyError] = useState<unknown>(null);
  const [runningProcesses, setRunningProcesses] = useState<RunningAdobeProcess[]>([]);

  const [installations, setInstallations] = useState<AppInstallation[]>([]);
  const [selectedVersionOpt, setSelectedVersionOpt] = useState<string>(CUSTOM_VALUE);
  const [customVersion, setCustomVersion] = useState('25.0');
  const [selectedProfileOpt, setSelectedProfileOpt] = useState<string>(CUSTOM_VALUE);
  const [customProfile, setCustomProfile] = useState('Profile-Default');

  const [convertKys, setConvertKys] = useState(true);
  const [enableDebugMode, setEnableDebugMode] = useState(true);
  const [upiaAvailable, setUpiaAvailable] = useState(false);
  const [mode, setMode] = useState<'merge' | 'overwrite'>('merge');
  const [selectedCategories, setSelectedCategories] = useState<Set<CategoryId>>(new Set());
  const [excludedPrefixes, setExcludedPrefixes] = useState<Set<string>>(new Set());
  const [inspectedIndex, setInspectedIndex] = useState<number | null>(null);
  const [plan, setPlan] = useState<RestorePlan | null>(null);
  const [result, setResult] = useState<RestoreResult | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [restoreProgress, setRestoreProgress] = useState<RestoreProgress | null>(null);

  const checkProcesses = async () => {
    const procs = await window.maeApi.checkRunningProcesses();
    setRunningProcesses(procs);
  };

  useEffect(() => {
    void checkProcesses();
    void window.maeApi.detectUpia().then((res) => setUpiaAvailable(res.available));
    return window.maeApi.onRestoreProgress(setRestoreProgress);
  }, []);

  const targetVersion =
    selectedVersionOpt === CUSTOM_VALUE ? customVersion.trim() : selectedVersionOpt;
  const targetProfileName =
    selectedProfileOpt === CUSTOM_VALUE ? customProfile.trim() : selectedProfileOpt;

  const activeInst = installations.find((i) => i.version === selectedVersionOpt);

  const loadBackupFromPath = async (sourcePath: string) => {
    setLoadError(null);
    setApplyError(null);
    setResult(null);
    setPlan(null);
    setLoadingSource(sourcePath);
    setBusy(true);
    try {
      const data = await window.maeApi.loadBackup(sourcePath);
      setLoaded(data);

      const fallbackVer = data.manifest.premiereVersion || '25.0';
      const fallbackProf = data.manifest.profileName || 'Profile-Default';
      setCustomVersion(fallbackVer);
      setCustomProfile(fallbackProf);

      try {
        const scan = await window.maeApi.scanApp(data.manifest.appId);
        setInstallations(scan.installations);
        const matchedInst =
          scan.installations.find((i) => i.version === fallbackVer) || scan.installations[0];
        if (matchedInst) {
          setSelectedVersionOpt(matchedInst.version);
          const matchedProf =
            matchedInst.profiles.find((p) => p.name === fallbackProf) || matchedInst.profiles[0];
          setSelectedProfileOpt(matchedProf ? matchedProf.name : CUSTOM_VALUE);
        } else {
          setSelectedVersionOpt(CUSTOM_VALUE);
          setSelectedProfileOpt(CUSTOM_VALUE);
        }
      } catch {
        setInstallations([]);
        setSelectedVersionOpt(CUSTOM_VALUE);
        setSelectedProfileOpt(CUSTOM_VALUE);
      }

      const cats = new Set<CategoryId>(data.manifest.files.map((f) => f.category));
      setSelectedCategories(cats);
      setExcludedPrefixes(new Set());
      setInspectedIndex(null);
    } catch (err) {
      setLoaded(null);
      setLoadError(err);
    } finally {
      setLoadingSource(null);
      setBusy(false);
    }
  };

  useEffect(() => {
    if (initialSourcePath) {
      void loadBackupFromPath(initialSourcePath);
      onConsumedInitialSource?.();
    }
  }, [initialSourcePath]);

  const handleSelectSource = async (kind: 'file' | 'folder') => {
    const sourcePath = await window.maeApi.selectBackupSource(kind);
    if (!sourcePath) return;
    await loadBackupFromPath(sourcePath);
  };

  const handleGenerateDryRun = async () => {
    if (!loaded || !targetVersion || !targetProfileName) return;
    setApplyError(null);
    const generated = await window.maeApi.buildRestorePlan(loaded, {
      backupSourcePath: loaded.sourcePath,
      selectedCategories: Array.from(selectedCategories),
      excludedRelativePrefixes: Array.from(excludedPrefixes),
      targetVersion,
      targetProfileName,
      convertKys,
      mode
    });
    setPlan(generated);
  };

  const handleExecuteRestore = async () => {
    setConfirmOpen(false);
    if (!loaded || !plan || runningProcesses.length > 0) return;
    setBusy(true);
    setApplyError(null);
    setRestoreProgress(null);
    try {
      const res = await window.maeApi.executeRestore(loaded, plan);
      if (enableDebugMode) {
        await window.maeApi.enablePlayerDebugMode();
      }
      setResult(res);
    } catch (err) {
      setApplyError(err);
    } finally {
      setBusy(false);
      setRestoreProgress(null);
    }
  };

  const categoryCounts = useMemo(() => {
    const counts = new Map<CategoryId, number>();
    if (!loaded) return counts;
    for (const f of loaded.manifest.files) {
      counts.set(f.category, (counts.get(f.category) || 0) + 1);
    }
    return counts;
  }, [loaded]);

  const availableCategories = useMemo(
    () => Array.from(categoryCounts.keys()),
    [categoryCounts]
  );

  const restoreCategories = useMemo<CategoryScanResult[]>(() => {
    if (!loaded) return [];
    const cepByFolder = new Map(
      loaded.manifest.cepAlerts.map((ext) => [
        ext.path.split(/[\\/]/).pop() || ext.id,
        ext
      ])
    );

    return availableCategories.map((catId) => {
      const catFiles = loaded.manifest.files.filter((f) => f.category === catId);
      const entryMap = new Map<string, CategoryEntryItem>();

      for (const f of catFiles) {
        const parts = f.relativePath.split('/');
        // Formato: files/<category>/<idx>_<root>/<itemName>/...
        const prefix = parts.length >= 4 ? parts.slice(0, 4).join('/') : f.relativePath;
        const rawName =
          parts.length >= 4
            ? parts[3]
            : (parts[parts.length - 1] || f.relativePath).replace(/^\d+_/, '');
        const cepInfo = catId === 'cep-extensions' ? cepByFolder.get(rawName) : undefined;
        const displayName = cepInfo
          ? cepInfo.version
            ? `${cepInfo.name} (v${cepInfo.version})`
            : cepInfo.name
          : rawName;

        const existing = entryMap.get(prefix);
        if (existing) {
          existing.size += f.size;
        } else {
          entryMap.set(prefix, {
            name: displayName,
            path: prefix,
            size: f.size,
            isDirectory: parts.length > 4,
            ...(cepInfo && cepInfo.nativeBinaries.length > 0 ? { hasNativeBinaries: true } : {})
          });
        }
      }

      const entries = Array.from(entryMap.values()).sort((a, b) => a.name.localeCompare(b.name));
      const totalBytes = catFiles.reduce((sum, f) => sum + f.size, 0);
      const hasSystemPaths = catFiles.some((f) => f.scope === 'system');
      const compatibility = catFiles[0]?.compatibility ?? 'portable';

      return {
        categoryId: catId,
        scope: hasSystemPaths ? 'system' : 'user',
        hasSystemPaths,
        compatibility,
        paths: [],
        fileCount: catFiles.length,
        totalBytes,
        selectedByDefault: true,
        ...(catId === 'cep-extensions' && loaded.manifest.cepAlerts.length > 0
          ? { cepExtensions: loaded.manifest.cepAlerts }
          : {}),
        entries
      };
    });
  }, [loaded, availableCategories]);

  const toggleCategory = (cat: CategoryId) => {
    setSelectedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
    setPlan(null);
  };

  const toggleEntryPrefix = (prefix: string) => {
    setExcludedPrefixes((prev) => {
      const next = new Set(prev);
      if (next.has(prefix)) next.delete(prefix);
      else next.add(prefix);
      return next;
    });
    setPlan(null);
  };

  const setEntriesExcluded = (prefixes: string[], exclude: boolean) => {
    setExcludedPrefixes((prev) => {
      const next = new Set(prev);
      for (const p of prefixes) {
        if (exclude) next.add(p);
        else next.delete(p);
      }
      return next;
    });
    setPlan(null);
  };

  const actionSummary = useMemo(() => {
    const counts = new Map<RestoreActionKind, number>();
    if (!plan) return counts;
    for (const item of plan.items) {
      counts.set(item.action, (counts.get(item.action) || 0) + 1);
    }
    return counts;
  }, [plan]);

  const groupedPlanItems = useMemo(() => {
    if (!plan) return [];
    const groups = new Map<
      string,
      {
        key: string;
        category: CategoryId;
        groupName: string;
        items: Array<{ label: string; targetPath: string; action: RestoreActionKind }>;
        actions: Map<RestoreActionKind, number>;
      }
    >();

    for (const item of plan.items) {
      const parts = item.relativePath.split('/');
      const groupName = parts.length >= 5 ? parts[3] : '';
      const key = `${item.category}::${groupName}`;
      const shortLabel =
        parts.length >= 5
          ? parts.slice(4).join('/')
          : parts.length >= 4
            ? parts.slice(3).join('/')
            : item.relativePath;

      let group = groups.get(key);
      if (!group) {
        group = {
          key,
          category: item.category,
          groupName,
          items: [],
          actions: new Map()
        };
        groups.set(key, group);
      }
      group.items.push({ label: shortLabel, targetPath: item.targetPath, action: item.action });
      group.actions.set(item.action, (group.actions.get(item.action) || 0) + 1);
    }

    return Array.from(groups.values());
  }, [plan]);

  const currentStep = result ? 3 : plan ? 2 : loaded ? 1 : 0;
  const canPreview = Boolean(loaded && targetVersion && targetProfileName && selectedCategories.size > 0);
  const canApply = Boolean(plan && !busy && runningProcesses.length === 0);
  const currentIsMac = /mac/i.test(navigator.platform || navigator.userAgent);
  const isCrossOs = loaded ? (loaded.manifest.sourceOs === 'darwin') !== currentIsMac : false;
  const hasShortcuts = availableCategories.includes('shortcuts');
  const hasCep = availableCategories.includes('cep-extensions');

  return (
    <>
      <main className="mx-auto max-w-6xl space-y-4 px-5 pb-24 pt-4">
        <Stepper
          label={t.restore.stepsAria}
          steps={[
            t.restore.stepChoose,
            t.restore.stepOptions,
            t.restore.stepPreview,
            t.restore.stepApply
          ]}
          current={currentStep}
        />

        <OpenAppsBanner processes={runningProcesses} onRecheck={() => void checkProcesses()} />

        {/* 1. Escolher backup (compacto) */}
        <section className="space-y-2.5 rounded-lg border border-spectrum-border bg-spectrum-surface p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-sm font-semibold text-spectrum-text-primary">
              {t.restore.sourceTitle}
            </h1>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSelectSource('file')}
                className="inline-flex items-center gap-1.5 rounded-md border border-spectrum-border bg-spectrum-canvas px-3 py-1.5 text-xs font-medium text-spectrum-text-primary hover:border-spectrum-accent"
              >
                <FileArchive aria-hidden="true" className="size-3.5 text-spectrum-accent-text" />
                {t.restore.chooseFile}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSelectSource('folder')}
                className="inline-flex items-center gap-1.5 rounded-md border border-spectrum-border bg-spectrum-canvas px-3 py-1.5 text-xs font-medium text-spectrum-text-primary hover:border-spectrum-accent"
              >
                <FolderOpen aria-hidden="true" className="size-3.5 text-spectrum-accent-text" />
                {t.restore.chooseFolder}
              </button>
            </div>
          </div>

          {loadingSource && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center gap-3 rounded-md border border-spectrum-accent/40 bg-spectrum-accent/10 px-3 py-2.5 text-xs text-spectrum-text-primary"
            >
              <Loader2 aria-hidden="true" className="size-4 shrink-0 animate-spin text-spectrum-accent-text" />
              <div className="min-w-0">
                <p className="font-medium">{t.restore.loadingBackup}</p>
                <p className="truncate font-mono text-[11px] text-spectrum-text-secondary" title={loadingSource}>
                  {loadingSource}
                </p>
              </div>
            </div>
          )}

          {loadError !== null && (
            <ErrorMessage title={t.restore.loadErrorTitle} error={loadError} />
          )}

          {!loadingSource && loaded && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-spectrum-ok/40 bg-spectrum-ok-bg/60 px-3 py-2 text-xs text-spectrum-text-primary"
            >
              <span className="font-medium">
                {t.restore.verified(
                  `${osName(loaded.manifest.sourceOs)} • ${loaded.manifest.appId} ${loaded.manifest.premiereVersion} • ${loaded.manifest.profileName}`
                )}
              </span>
              <span className="tabular-nums text-spectrum-text-secondary">
                {t.restore.available(loaded.manifest.files.length)}
              </span>
            </div>
          )}
        </section>

        {/* 2. Destino e opções */}
        {loaded && (
          <section className="space-y-4 rounded-lg border border-spectrum-border bg-spectrum-surface p-3.5">
            <h2 className="text-sm font-semibold text-spectrum-text-primary">
              {t.restore.optionsTitle}
            </h2>

            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor={versionSelectId}
                  className="block text-[11px] font-medium text-spectrum-text-secondary"
                >
                  {t.restore.targetVersion}
                </label>
                <select
                  id={versionSelectId}
                  value={selectedVersionOpt}
                  onChange={(e) => {
                    const nextVer = e.target.value;
                    setSelectedVersionOpt(nextVer);
                    setPlan(null);
                    const inst = installations.find((i) => i.version === nextVer);
                    if (inst && inst.profiles.length > 0) {
                      setSelectedProfileOpt(inst.profiles[0].name);
                    } else {
                      setSelectedProfileOpt(CUSTOM_VALUE);
                    }
                  }}
                  className="w-full rounded-md border border-spectrum-border bg-spectrum-canvas px-2.5 py-1.5 text-xs text-spectrum-text-primary"
                >
                  {installations.map((inst) => (
                    <option key={inst.version} value={inst.version}>
                      {inst.version}
                    </option>
                  ))}
                  <option value={CUSTOM_VALUE}>{t.restore.other}</option>
                </select>
                {selectedVersionOpt === CUSTOM_VALUE && (
                  <div>
                    <label htmlFor={customVersionId} className="sr-only">
                      {t.restore.newVersion}
                    </label>
                    <input
                      id={customVersionId}
                      type="text"
                      value={customVersion}
                      placeholder={t.restore.newVersion}
                      onChange={(e) => {
                        setCustomVersion(e.target.value);
                        setPlan(null);
                      }}
                      className="w-full rounded-md border border-spectrum-border bg-spectrum-canvas px-2.5 py-1.5 text-xs text-spectrum-text-primary"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor={profileSelectId}
                  className="block text-[11px] font-medium text-spectrum-text-secondary"
                >
                  {t.restore.targetProfile}
                </label>
                <select
                  id={profileSelectId}
                  value={selectedProfileOpt}
                  onChange={(e) => {
                    setSelectedProfileOpt(e.target.value);
                    setPlan(null);
                  }}
                  className="w-full rounded-md border border-spectrum-border bg-spectrum-canvas px-2.5 py-1.5 text-xs text-spectrum-text-primary"
                >
                  {(activeInst?.profiles || []).map((prof) => (
                    <option key={prof.name} value={prof.name}>
                      {prof.name}
                    </option>
                  ))}
                  <option value={CUSTOM_VALUE}>{t.restore.other}</option>
                </select>
                {selectedProfileOpt === CUSTOM_VALUE && (
                  <div>
                    <label htmlFor={customProfileId} className="sr-only">
                      {t.restore.newProfile}
                    </label>
                    <input
                      id={customProfileId}
                      type="text"
                      value={customProfile}
                      placeholder={t.restore.newProfile}
                      onChange={(e) => {
                        setCustomProfile(e.target.value);
                        setPlan(null);
                      }}
                      className="w-full rounded-md border border-spectrum-border bg-spectrum-canvas px-2.5 py-1.5 text-xs text-spectrum-text-primary"
                    />
                  </div>
                )}
              </div>
            </div>

            <fieldset className="space-y-1.5">
              <legend className="text-[11px] font-medium text-spectrum-text-secondary">
                {t.restore.modeLegend}
              </legend>
              <div className="grid gap-2.5 md:grid-cols-2">
                <label
                  className={`flex cursor-pointer items-start gap-2 rounded-md border p-2.5 text-xs ${
                    mode === 'merge'
                      ? 'border-spectrum-accent bg-spectrum-accent/10'
                      : 'border-spectrum-border bg-spectrum-canvas'
                  }`}
                >
                  <input
                    type="radio"
                    name="restoreMode"
                    checked={mode === 'merge'}
                    onChange={() => {
                      setMode('merge');
                      setPlan(null);
                    }}
                    className="mt-0.5"
                  />
                  <span>
                    <strong className="block text-spectrum-text-primary">{t.restore.modeMerge}</strong>
                    <span className="text-pretty text-[11px] text-spectrum-text-secondary">
                      {t.restore.modeMergeHint}
                    </span>
                  </span>
                </label>

                <label
                  className={`flex cursor-pointer items-start gap-2 rounded-md border p-2.5 text-xs ${
                    mode === 'overwrite'
                      ? 'border-spectrum-accent bg-spectrum-accent/10'
                      : 'border-spectrum-border bg-spectrum-canvas'
                  }`}
                >
                  <input
                    type="radio"
                    name="restoreMode"
                    checked={mode === 'overwrite'}
                    onChange={() => {
                      setMode('overwrite');
                      setPlan(null);
                    }}
                    className="mt-0.5"
                  />
                  <span>
                    <strong className="block text-spectrum-text-primary">
                      {t.restore.modeOverwrite}
                    </strong>
                    <span className="text-pretty text-[11px] text-spectrum-text-secondary">
                      {t.restore.modeOverwriteHint}
                    </span>
                  </span>
                </label>
              </div>
            </fieldset>

            <fieldset className="space-y-1.5">
              <legend className="text-[11px] font-medium text-spectrum-text-secondary">
                {t.restore.itemsLegend}
              </legend>
              <div className="grid grid-cols-1 items-start gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {restoreCategories.map((cat, idx) => (
                  <CategoryCheckCard
                    key={cat.categoryId}
                    category={cat}
                    checked={selectedCategories.has(cat.categoryId)}
                    compatibilityOverride={!isCrossOs ? 'portable' : undefined}
                    onToggle={toggleCategory}
                    onInspect={() => setInspectedIndex(idx)}
                  />
                ))}
              </div>
            </fieldset>

            {(isCrossOs && hasShortcuts) || hasCep ? (
              <div className="flex flex-wrap gap-4 border-t border-spectrum-border/70 pt-3 text-xs text-spectrum-text-primary">
                {isCrossOs && hasShortcuts && (
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={convertKys}
                      onChange={(e) => {
                        setConvertKys(e.target.checked);
                        setPlan(null);
                      }}
                    />
                    {t.restore.convertKys}
                  </label>
                )}
                {hasCep && (
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={enableDebugMode}
                      onChange={(e) => setEnableDebugMode(e.target.checked)}
                    />
                    {t.restore.debugMode}
                  </label>
                )}
              </div>
            ) : null}

            {/* 3. Prévia das mudanças (quando gerada) */}
            {plan && (
              <div className="space-y-2.5 border-t border-spectrum-border pt-3">
                <p className="text-xs font-semibold tabular-nums text-spectrum-text-primary">
                  {t.restore.previewCount(plan.items.length)}
                </p>
                <div className="flex flex-wrap gap-2">
                  {ACTION_ORDER.map((action) => {
                    const count = actionSummary.get(action) || 0;
                    if (count === 0) return null;
                    return (
                      <span
                        key={action}
                        className="rounded-full border border-spectrum-border bg-spectrum-canvas px-2.5 py-0.5 text-xs tabular-nums text-spectrum-text-primary"
                      >
                        <strong>{count}</strong> {t.restore.actions[action]}
                      </span>
                    );
                  })}
                </div>
                <details className="text-xs text-spectrum-text-secondary">
                  <summary className="cursor-pointer font-medium text-spectrum-text-primary">
                    {t.restore.fullList}
                  </summary>
                  <div className="mt-2 max-h-60 space-y-1.5 overflow-y-auto pr-1">
                    {groupedPlanItems.map((group) => {
                      const catTitle = t.categories[group.category].name;
                      const headerTitle = group.groupName
                        ? `${catTitle} • ${group.groupName}`
                        : catTitle;
                      const previewItems = group.items.slice(0, 80);
                      const extraCount = group.items.length - previewItems.length;
                      return (
                        <details
                          key={group.key}
                          className="rounded-md border border-spectrum-border bg-spectrum-canvas/70 px-2.5 py-1.5"
                        >
                          <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 text-xs font-semibold text-spectrum-text-primary">
                            <span>{headerTitle}</span>
                            <span className="flex flex-wrap items-center gap-1.5 text-[11px] font-normal tabular-nums text-spectrum-text-secondary">
                              <span>{t.common.files(group.items.length)}</span>
                              {ACTION_ORDER.map((act) => {
                                const c = group.actions.get(act) || 0;
                                if (c === 0) return null;
                                return (
                                  <span
                                    key={act}
                                    className="rounded-full border border-spectrum-border bg-spectrum-surface px-2 py-0.5 text-[10px]"
                                  >
                                    {c} {t.restore.actions[act]}
                                  </span>
                                );
                              })}
                            </span>
                          </summary>
                          <ul className="mt-2 space-y-1 border-t border-spectrum-border/60 pt-2 pl-3 font-mono text-[11px]">
                            {previewItems.map((entry, idx) => (
                              <li key={`${entry.label}-${idx}`} className="flex flex-wrap items-baseline justify-between gap-2">
                                <span className="text-spectrum-text-primary">
                                  - {entry.label}
                                </span>
                                <span className="truncate text-[10px] text-spectrum-text-muted" title={entry.targetPath}>
                                  [{t.restore.actions[entry.action]}] {entry.targetPath}
                                </span>
                              </li>
                            ))}
                            {extraCount > 0 && (
                              <li className="text-spectrum-text-muted">
                                … +{extraCount} arquivo(s)
                              </li>
                            )}
                          </ul>
                        </details>
                      );
                    })}
                  </div>
                </details>
              </div>
            )}

            {busy && restoreProgress && restoreProgress.total > 0 && (
              <div className="space-y-1.5 border-t border-spectrum-border pt-3">
                <div className="flex items-center justify-between text-xs text-spectrum-text-secondary">
                  <span>{t.restore.progressText(restoreProgress.current, restoreProgress.total)}</span>
                  <span className="tabular-nums">
                    {Math.round((restoreProgress.current / restoreProgress.total) * 100)}%
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-valuenow={restoreProgress.current}
                  aria-valuemin={0}
                  aria-valuemax={restoreProgress.total}
                  className="h-2 w-full overflow-hidden rounded-full bg-spectrum-canvas"
                >
                  <div
                    className="h-full bg-spectrum-accent transition-all"
                    style={{
                      width: `${Math.round((restoreProgress.current / restoreProgress.total) * 100)}%`
                    }}
                  />
                </div>
              </div>
            )}

            {applyError !== null && (
              <ErrorMessage title={t.restore.applyErrorTitle} error={applyError} />
            )}

            {result && (
            <div
              role="status"
              className="space-y-3 rounded-md border border-spectrum-ok/40 bg-spectrum-ok-bg p-3 text-xs text-spectrum-text-primary"
            >
              <div className="flex items-start gap-2.5">
                <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-spectrum-ok-text" />
                <div className="space-y-0.5">
                  <p className="font-semibold">{t.restore.resultTitle}</p>
                  <p className="tabular-nums">
                    {t.restore.resultBody(
                      result.appliedCount,
                      result.convertedCount,
                      result.skippedCount
                    )}
                  </p>
                  <p className="text-spectrum-text-secondary">{t.restore.resultTip}</p>
                </div>
              </div>

              {result.warnings.length > 0 && (
                <div className="rounded border border-spectrum-warn/40 bg-spectrum-warn-bg/60 p-2.5">
                  <p className="mb-1 font-semibold text-spectrum-warn">{t.restore.warningsTitle}</p>
                  <ul className="list-disc space-y-0.5 pl-4 text-spectrum-text-primary">
                    {result.warnings.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              {loaded.manifest.nativeInventory.length > 0 && (
                <div className="rounded border border-spectrum-border bg-spectrum-canvas/80 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">
                      {t.restore.pluginsTitle(loaded.manifest.nativeInventory.length)}
                    </span>
                    <div className="flex items-center gap-2">
                      {upiaAvailable && (
                        <span className="rounded bg-spectrum-info-bg px-2 py-0.5 text-xs text-spectrum-info-text">
                          {t.restore.upia}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          const md = [
                            `# ${t.restore.pluginsTitle(loaded.manifest.nativeInventory.length)}`,
                            ...loaded.manifest.nativeInventory.map(
                              (i) => `- [ ] [${i.kind.toUpperCase()}] ${i.name} (${i.sourcePath})`
                            )
                          ].join('\n');
                          void window.maeApi.saveTextFile('checklist-plugins-mae.md', md);
                        }}
                        className="rounded border border-spectrum-border px-2.5 py-1 text-xs hover:border-spectrum-accent"
                      >
                        {t.restore.saveChecklist}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {loaded && (
        <CategoryDetailModal
          categories={restoreCategories}
          activeIndex={inspectedIndex}
          selectedCategories={selectedCategories}
          excludedPaths={excludedPrefixes}
          sameOs={!isCrossOs}
          onSelectIndex={setInspectedIndex}
          onToggleCategory={toggleCategory}
          onToggleEntry={toggleEntryPrefix}
          onSetEntriesExcluded={setEntriesExcluded}
          onOpenPath={(p) => void window.maeApi.openPath(p)}
        />
      )}

      <ConfirmDialog
        open={confirmOpen}
        title={t.restore.confirmTitle}
        body={mode === 'overwrite' ? t.restore.confirmOverwriteBody : t.restore.confirmBody}
        confirmLabel={t.restore.confirmApply}
        closeLabel={t.common.close}
        onConfirm={() => void handleExecuteRestore()}
        onClose={() => setConfirmOpen(false)}
      />
      </main>

      {/* Barra fixa inferior de Prévia e Aplicação */}
      {loaded && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-spectrum-border bg-spectrum-surface/95 backdrop-blur">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3">
            <p className="text-xs text-spectrum-text-secondary">
              {runningProcesses.length > 0 ? (
                <span className="text-spectrum-warn">{t.openApps.blocked}</span>
              ) : !canPreview ? (
                t.restore.needTarget
              ) : !plan ? (
                t.restore.previewNote
              ) : (
                <span className="font-medium text-spectrum-text-primary">
                  {t.restore.previewCount(plan.items.length)}
                </span>
              )}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!canPreview || busy}
                onClick={() => void handleGenerateDryRun()}
                className="rounded-md border border-spectrum-accent bg-spectrum-accent/15 px-3.5 py-2 text-xs font-medium text-spectrum-text-primary hover:bg-spectrum-accent/25 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t.restore.previewButton}
              </button>
              <button
                type="button"
                disabled={!canApply}
                onClick={() => setConfirmOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-md bg-spectrum-accent px-4 py-2 text-xs font-semibold text-white hover:bg-spectrum-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Play aria-hidden="true" className="size-3.5" />
                {busy ? t.restore.applying : t.restore.apply}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
