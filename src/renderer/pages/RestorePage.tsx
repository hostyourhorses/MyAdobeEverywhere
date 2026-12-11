import React, { useEffect, useId, useMemo, useState } from 'react';
import { CheckCircle2, FileArchive, FolderOpen, Play } from 'lucide-react';
import type { RunningAdobeProcess } from '../../core/systemTools';
import type {
  AppInstallation,
  CategoryId,
  LoadedBackup,
  RestoreActionKind,
  RestorePlan,
  RestoreProgress,
  RestoreResult
} from '../../core/types';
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
    } catch (err) {
      setLoaded(null);
      setLoadError(err);
    } finally {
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

  const actionSummary = useMemo(() => {
    const counts = new Map<RestoreActionKind, number>();
    if (!plan) return counts;
    for (const item of plan.items) {
      counts.set(item.action, (counts.get(item.action) || 0) + 1);
    }
    return counts;
  }, [plan]);

  const currentStep = result ? 3 : plan ? 2 : loaded ? 1 : 0;
  const canPreview = Boolean(loaded && targetVersion && targetProfileName && selectedCategories.size > 0);
  const canApply = Boolean(plan && !busy && runningProcesses.length === 0);

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-6 py-6">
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

      {/* 1. Escolher backup */}
      <section className="space-y-3 rounded-lg border border-spectrum-border bg-spectrum-surface p-5">
        <h1 className="text-balance text-base font-semibold text-spectrum-text-primary">
          {t.restore.sourceTitle}
        </h1>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleSelectSource('file')}
            className="inline-flex items-center gap-2 rounded-md border border-spectrum-border bg-spectrum-canvas px-4 py-2 text-xs font-medium text-spectrum-text-primary hover:border-spectrum-accent"
          >
            <FileArchive aria-hidden="true" className="size-4 text-spectrum-accent-text" />
            {t.restore.chooseFile}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleSelectSource('folder')}
            className="inline-flex items-center gap-2 rounded-md border border-spectrum-border bg-spectrum-canvas px-4 py-2 text-xs font-medium text-spectrum-text-primary hover:border-spectrum-accent"
          >
            <FolderOpen aria-hidden="true" className="size-4 text-spectrum-accent-text" />
            {t.restore.chooseFolder}
          </button>
        </div>

        {loadError !== null && (
          <ErrorMessage title={t.restore.loadErrorTitle} error={loadError} />
        )}

        {loaded && (
          <div
            role="status"
            className="rounded-md border border-spectrum-ok/40 bg-spectrum-ok-bg/60 p-3 text-xs text-spectrum-text-primary"
          >
            <p className="font-medium">
              {t.restore.verified(
                `${osName(loaded.manifest.sourceOs)} • ${loaded.manifest.appId} ${loaded.manifest.premiereVersion} • ${loaded.manifest.profileName}`
              )}
            </p>
            <p className="mt-0.5 tabular-nums text-spectrum-text-secondary">
              {t.restore.available(loaded.manifest.files.length)}
            </p>
          </div>
        )}
      </section>

      {/* 2. Destino e opções */}
      {loaded && (
        <section className="space-y-5 rounded-lg border border-spectrum-border bg-spectrum-surface p-5">
          <h2 className="text-balance text-base font-semibold text-spectrum-text-primary">
            {t.restore.optionsTitle}
          </h2>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label
                htmlFor={versionSelectId}
                className="block text-xs font-medium text-spectrum-text-secondary"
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
                className="w-full rounded-md border border-spectrum-border bg-spectrum-canvas px-3 py-2 text-sm text-spectrum-text-primary"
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
                    className="w-full rounded-md border border-spectrum-border bg-spectrum-canvas px-3 py-2 text-sm text-spectrum-text-primary"
                  />
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label
                htmlFor={profileSelectId}
                className="block text-xs font-medium text-spectrum-text-secondary"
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
                className="w-full rounded-md border border-spectrum-border bg-spectrum-canvas px-3 py-2 text-sm text-spectrum-text-primary"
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
                    className="w-full rounded-md border border-spectrum-border bg-spectrum-canvas px-3 py-2 text-sm text-spectrum-text-primary"
                  />
                </div>
              )}
            </div>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-xs font-medium text-spectrum-text-secondary">
              {t.restore.modeLegend}
            </legend>
            <div className="grid gap-3 md:grid-cols-2">
              <label
                className={`flex cursor-pointer items-start gap-2.5 rounded-md border p-3 text-xs ${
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
                  <span className="text-pretty text-spectrum-text-secondary">
                    {t.restore.modeMergeHint}
                  </span>
                </span>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-2.5 rounded-md border p-3 text-xs ${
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
                  <span className="text-pretty text-spectrum-text-secondary">
                    {t.restore.modeOverwriteHint}
                  </span>
                </span>
              </label>
            </div>
          </fieldset>

          <fieldset className="space-y-2">
            <legend className="text-xs font-medium text-spectrum-text-secondary">
              {t.restore.itemsLegend}
            </legend>
            <div className="grid gap-2 md:grid-cols-2">
              {availableCategories.map((cat) => {
                const active = selectedCategories.has(cat);
                const count = categoryCounts.get(cat) || 0;
                return (
                  <label
                    key={cat}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-md border px-3 py-2 text-xs ${
                      active
                        ? 'border-spectrum-accent bg-spectrum-accent/10 text-spectrum-text-primary'
                        : 'border-spectrum-border bg-spectrum-canvas text-spectrum-text-secondary'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={() => {
                          setSelectedCategories((prev) => {
                            const next = new Set(prev);
                            if (next.has(cat)) next.delete(cat);
                            else next.add(cat);
                            return next;
                          });
                          setPlan(null);
                        }}
                      />
                      <span>{t.categories[cat].name}</span>
                    </span>
                    <span className="tabular-nums text-spectrum-text-muted">
                      {t.common.files(count)}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="flex flex-wrap gap-4 text-xs text-spectrum-text-primary">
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
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={enableDebugMode}
                onChange={(e) => setEnableDebugMode(e.target.checked)}
              />
              {t.restore.debugMode}
            </label>
          </div>

          {/* 3. Prévia das mudanças */}
          <div className="space-y-3 border-t border-spectrum-border pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-spectrum-text-primary">
                  {t.restore.previewTitle}
                </h3>
                <p className="text-xs text-spectrum-text-secondary">{t.restore.previewNote}</p>
              </div>
              <button
                type="button"
                disabled={!canPreview}
                onClick={() => void handleGenerateDryRun()}
                className="rounded-md border border-spectrum-accent bg-spectrum-accent/15 px-4 py-2 text-xs font-medium text-spectrum-text-primary hover:bg-spectrum-accent/25 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t.restore.previewButton}
              </button>
            </div>
            {!canPreview && (
              <p className="text-xs text-spectrum-text-muted">{t.restore.needTarget}</p>
            )}

            {plan && (
              <div className="space-y-3 rounded-md border border-spectrum-border bg-spectrum-canvas p-3 text-xs">
                <p className="font-semibold tabular-nums text-spectrum-text-primary">
                  {t.restore.previewCount(plan.items.length)}
                </p>
                <div className="flex flex-wrap gap-2">
                  {ACTION_ORDER.map((action) => {
                    const count = actionSummary.get(action) || 0;
                    if (count === 0) return null;
                    return (
                      <span
                        key={action}
                        className="rounded-full border border-spectrum-border bg-spectrum-surface px-2.5 py-1 tabular-nums text-spectrum-text-primary"
                      >
                        <strong>{count}</strong> {t.restore.actions[action]}
                      </span>
                    );
                  })}
                </div>
                <details className="text-spectrum-text-secondary">
                  <summary className="cursor-pointer font-medium text-spectrum-text-primary">
                    {t.restore.fullList}
                  </summary>
                  <ul className="mt-2 max-h-44 space-y-1 overflow-y-auto font-mono text-xs">
                    {plan.items.map((item, idx) => (
                      <li key={`${item.relativePath}-${idx}`}>
                        [{t.restore.actions[item.action]}] {item.relativePath}
                      </li>
                    ))}
                  </ul>
                </details>
              </div>
            )}
          </div>

          {/* 4. Aplicar */}
          <div className="space-y-2 border-t border-spectrum-border pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-spectrum-text-primary">
                {t.restore.applyTitle}
              </h3>
              <button
                type="button"
                disabled={!canApply}
                onClick={() => setConfirmOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-md bg-spectrum-accent px-5 py-2 text-sm font-medium text-white hover:bg-spectrum-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Play aria-hidden="true" className="size-4" />
                {busy ? t.restore.applying : t.restore.apply}
              </button>
            </div>
            {runningProcesses.length > 0 ? (
              <p className="text-xs text-spectrum-warn">{t.openApps.blocked}</p>
            ) : !plan ? (
              <p className="text-xs text-spectrum-text-muted">{t.restore.needPreview}</p>
            ) : null}
          </div>

          {busy && restoreProgress && restoreProgress.total > 0 && (
            <div className="space-y-1.5">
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
  );
};
