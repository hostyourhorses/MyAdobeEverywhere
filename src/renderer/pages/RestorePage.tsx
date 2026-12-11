import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileArchive, FolderOpen, Play, RefreshCw, ShieldAlert } from 'lucide-react';
import { RunningAdobeProcess } from '../../core/systemTools';
import { CategoryId, LoadedBackup, RestorePlan, RestoreResult } from '../../core/types';

interface RestorePageProps {
  lang: 'pt-BR' | 'en-US';
}

export const RestorePage: React.FC<RestorePageProps> = ({ lang }) => {
  const [loaded, setLoaded] = useState<LoadedBackup | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [runningProcesses, setRunningProcesses] = useState<RunningAdobeProcess[]>([]);
  const [targetVersion, setTargetVersion] = useState('25.0');
  const [targetProfileName, setTargetProfileName] = useState('Profile-Default');
  const [convertKys, setConvertKys] = useState(true);
  const [enableDebugMode, setEnableDebugMode] = useState(true);
  const [upiaAvailable, setUpiaAvailable] = useState(false);
  const [mode, setMode] = useState<'merge' | 'overwrite'>('merge');
  const [selectedCategories, setSelectedCategories] = useState<Set<CategoryId>>(new Set());
  const [plan, setPlan] = useState<RestorePlan | null>(null);
  const [result, setResult] = useState<RestoreResult | null>(null);
  const [busy, setBusy] = useState(false);

  const checkProcesses = async () => {
    const procs = await window.maeApi.checkRunningProcesses();
    setRunningProcesses(procs);
  };

  useEffect(() => {
    void checkProcesses();
    void window.maeApi.detectUpia().then((res) => setUpiaAvailable(res.available));
  }, []);

  const handleSelectSource = async (kind: 'file' | 'folder') => {
    setLoadError(null);
    setResult(null);
    setPlan(null);
    const sourcePath = await window.maeApi.selectBackupSource(kind);
    if (!sourcePath) return;

    setBusy(true);
    try {
      const data = await window.maeApi.loadBackup(sourcePath);
      setLoaded(data);
      setTargetVersion(data.manifest.premiereVersion || '25.0');
      setTargetProfileName(data.manifest.profileName || 'Profile-Default');
      const cats = new Set<CategoryId>(data.manifest.files.map((f) => f.category));
      setSelectedCategories(cats);
    } catch (err) {
      setLoaded(null);
      setLoadError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateDryRun = async () => {
    if (!loaded) return;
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
    if (!loaded || !plan || runningProcesses.length > 0) return;
    setBusy(true);
    try {
      const res = await window.maeApi.executeRestore(loaded, plan);
      if (enableDebugMode) {
        await window.maeApi.enablePlayerDebugMode();
      }
      setResult(res);
    } finally {
      setBusy(false);
    }
  };

  const availableCategories = loaded
    ? Array.from(new Set(loaded.manifest.files.map((f) => f.category)))
    : [];

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-6 py-6">
      {/* ProcessGuard */}
      {runningProcesses.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-spectrum-warn/50 bg-spectrum-warn-bg p-4 text-xs">
          <div className="flex items-center gap-2.5 text-spectrum-warn">
            <ShieldAlert className="h-5 w-5 shrink-0" />
            <div>
              <p className="font-semibold">
                {lang === 'pt-BR'
                  ? 'Feche os aplicativos Adobe antes de restaurar:'
                  : 'Close Adobe apps before restoring:'}
              </p>
              <p className="text-[#F5F5F5]">
                {runningProcesses.map((p) => p.name).join(', ')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void checkProcesses()}
            className="inline-flex items-center gap-1.5 rounded border border-spectrum-warn/50 px-3 py-1.5 font-medium text-[#F5F5F5] hover:bg-spectrum-warn/20"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {lang === 'pt-BR' ? 'Verificar novamente' : 'Check again'}
          </button>
        </div>
      )}

      {/* Seleção do Backup */}
      <section className="rounded-lg border border-spectrum-border bg-spectrum-surface p-5">
        <h2 className="mb-3 text-base font-semibold text-[#F5F5F5]">
          {lang === 'pt-BR' ? '1. Carregar Backup (.maebackup ou Pasta aberta)' : '1. Load Backup (.maebackup or Open Folder)'}
        </h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleSelectSource('file')}
            className="inline-flex items-center gap-2 rounded-md border border-spectrum-border bg-spectrum-canvas px-4 py-2 text-xs font-medium text-[#F5F5F5] hover:border-spectrum-accent"
          >
            <FileArchive className="h-4 w-4 text-spectrum-accent" />
            {lang === 'pt-BR' ? 'Selecionar arquivo .maebackup' : 'Select .maebackup file'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleSelectSource('folder')}
            className="inline-flex items-center gap-2 rounded-md border border-spectrum-border bg-spectrum-canvas px-4 py-2 text-xs font-medium text-[#F5F5F5] hover:border-spectrum-accent"
          >
            <FolderOpen className="h-4 w-4 text-spectrum-accent" />
            {lang === 'pt-BR' ? 'Selecionar pasta aberta' : 'Select open folder'}
          </button>
        </div>

        {loadError && (
          <div className="mt-3 flex items-center gap-2 rounded-md border border-spectrum-danger/40 bg-spectrum-danger-bg p-3 text-xs text-spectrum-danger">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{loadError}</span>
          </div>
        )}

        {loaded && (
          <div className="mt-4 rounded-md border border-spectrum-ok/40 bg-spectrum-ok-bg/40 p-3 text-xs text-[#F5F5F5]">
            <p className="font-medium">
              {lang === 'pt-BR' ? 'Backup validado (SHA-256 OK):' : 'Backup validated (SHA-256 OK):'}{' '}
              {loaded.manifest.sourceOs} • {loaded.manifest.appId} {loaded.manifest.premiereVersion} •{' '}
              {loaded.manifest.profileName}
            </p>
            <p className="mt-0.5 text-[#B3B3B3]">
              {loaded.manifest.files.length} {lang === 'pt-BR' ? 'arquivos disponíveis' : 'files available'}
            </p>
          </div>
        )}
      </section>

      {/* Configuração de Destino & Dry-Run */}
      {loaded && (
        <section className="space-y-4 rounded-lg border border-spectrum-border bg-spectrum-surface p-5">
          <h2 className="text-base font-semibold text-[#F5F5F5]">
            {lang === 'pt-BR' ? '2. Destino e Opções de Restauração' : '2. Destination & Restore Options'}
          </h2>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-[#B3B3B3]">
                {lang === 'pt-BR' ? 'Versão de destino' : 'Target version'}
              </label>
              <input
                type="text"
                value={targetVersion}
                onChange={(e) => setTargetVersion(e.target.value)}
                className="w-full rounded-md border border-spectrum-border bg-spectrum-canvas px-3 py-2 text-sm text-[#F5F5F5]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#B3B3B3]">
                {lang === 'pt-BR' ? 'Perfil de destino (Profile-*)' : 'Target profile (Profile-*)'}
              </label>
              <input
                type="text"
                value={targetProfileName}
                onChange={(e) => setTargetProfileName(e.target.value)}
                className="w-full rounded-md border border-spectrum-border bg-spectrum-canvas px-3 py-2 text-sm text-[#F5F5F5]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="flex items-center gap-2 text-[#F5F5F5]">
              <input
                type="radio"
                name="restoreMode"
                checked={mode === 'merge'}
                onChange={() => setMode('merge')}
              />
              {lang === 'pt-BR' ? 'Mesclar (mantém existentes)' : 'Merge (keep existing)'}
            </label>
            <label className="flex items-center gap-2 text-[#F5F5F5]">
              <input
                type="radio"
                name="restoreMode"
                checked={mode === 'overwrite'}
                onChange={() => setMode('overwrite')}
              />
              {lang === 'pt-BR' ? 'Substituir existentes' : 'Overwrite existing'}
            </label>
            <label className="flex items-center gap-2 text-[#F5F5F5]">
              <input
                type="checkbox"
                checked={convertKys}
                onChange={(e) => setConvertKys(e.target.checked)}
              />
              {lang === 'pt-BR' ? 'Converter atalhos .kys (Ctrl ↔ Cmd)' : 'Convert .kys shortcuts (Ctrl ↔ Cmd)'}
            </label>
            <label className="flex items-center gap-2 text-[#F5F5F5]">
              <input
                type="checkbox"
                checked={enableDebugMode}
                onChange={(e) => setEnableDebugMode(e.target.checked)}
              />
              {lang === 'pt-BR' ? 'Ativar PlayerDebugMode (CSXS.11/12)' : 'Enable PlayerDebugMode (CSXS.11/12)'}
            </label>
          </div>

          <div className="flex flex-wrap gap-2">
            {availableCategories.map((cat) => {
              const active = selectedCategories.has(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setSelectedCategories((prev) => {
                      const next = new Set(prev);
                      if (next.has(cat)) next.delete(cat);
                      else next.add(cat);
                      return next;
                    });
                  }}
                  className={`rounded-full border px-3 py-1 text-xs ${
                    active
                      ? 'border-spectrum-accent bg-spectrum-accent/15 text-[#F5F5F5]'
                      : 'border-spectrum-border bg-spectrum-canvas text-[#808080]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void handleGenerateDryRun()}
              className="rounded-md border border-spectrum-accent bg-spectrum-accent/15 px-4 py-2 text-xs font-medium text-[#F5F5F5] hover:bg-spectrum-accent/25"
            >
              {lang === 'pt-BR' ? 'Gerar Preview (Dry-Run)' : 'Generate Preview (Dry-Run)'}
            </button>

            {plan && (
              <button
                type="button"
                disabled={busy || runningProcesses.length > 0}
                onClick={() => void handleExecuteRestore()}
                className="inline-flex items-center gap-1.5 rounded-md bg-spectrum-accent px-5 py-2 text-xs font-medium text-white hover:bg-spectrum-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5" />
                {lang === 'pt-BR' ? 'Executar Restauração' : 'Execute Restore'}
              </button>
            )}
          </div>

          {plan && (
            <div className="rounded-md border border-spectrum-border bg-spectrum-canvas p-3 text-xs">
              <p className="mb-2 font-semibold text-[#F5F5F5]">
                {lang === 'pt-BR' ? 'Preview (Dry-Run):' : 'Preview (Dry-Run):'} {plan.items.length}{' '}
                {lang === 'pt-BR' ? 'itens analisados' : 'items analyzed'}
              </p>
              <ul className="max-h-44 space-y-1 overflow-y-auto font-mono text-[11px] text-[#B3B3B3]">
                {plan.items.map((item, idx) => (
                  <li key={`${item.relativePath}-${idx}`}>
                    [{item.action}] {item.relativePath} {item.note ? `(${item.note})` : ''}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result && (
            <div className="space-y-3 rounded-md border border-spectrum-ok/40 bg-spectrum-ok-bg p-3 text-xs text-[#F5F5F5]">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-spectrum-ok" />
                <span>
                  {lang === 'pt-BR' ? 'Restauração concluída!' : 'Restore completed!'} {result.appliedCount}{' '}
                  {lang === 'pt-BR' ? 'aplicados' : 'applied'}, {result.convertedCount}{' '}
                  {lang === 'pt-BR' ? 'convertidos' : 'converted'}, {result.skippedCount}{' '}
                  {lang === 'pt-BR' ? 'pulados' : 'skipped'} (Rollback ID: {result.rollbackId}).
                </span>
              </div>

              {loaded.manifest.nativeInventory.length > 0 && (
                <div className="rounded border border-spectrum-border bg-spectrum-canvas/80 p-3">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">
                      {lang === 'pt-BR'
                        ? `Checklist de Plugins Nativos & UXP (${loaded.manifest.nativeInventory.length})`
                        : `Native Plugins & UXP Checklist (${loaded.manifest.nativeInventory.length})`}
                    </span>
                    <div className="flex items-center gap-2">
                      {upiaAvailable && (
                        <span className="rounded bg-spectrum-info-bg px-2 py-0.5 text-[10px] text-spectrum-info">
                          UPIA detectado
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          const md = [
                            '# Checklist de Plugins Nativos & UXP',
                            ...loaded.manifest.nativeInventory.map(
                              (i) => `- [ ] [${i.kind.toUpperCase()}] ${i.name} (${i.sourcePath})`
                            )
                          ].join('\n');
                          void window.maeApi.saveTextFile('checklist-plugins-mae.md', md);
                        }}
                        className="rounded border border-spectrum-border px-2.5 py-1 text-[11px] hover:border-spectrum-accent"
                      >
                        {lang === 'pt-BR' ? 'Salvar checklist (.md)' : 'Save checklist (.md)'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </main>
  );
};
