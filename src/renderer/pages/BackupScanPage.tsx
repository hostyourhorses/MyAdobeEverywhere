import React, { useEffect, useMemo, useState } from 'react';
import { FolderSearch, RefreshCw, FolderOpen, Layers } from 'lucide-react';
import { AdobeAppId, AdobeAppInfo, CategoryId, ScanSummary } from '../../core/types';
import { CategoryCheckCard, formatBytes } from '../components/CategoryCheckCard';

interface BackupScanPageProps {
  lang: 'pt-BR' | 'en-US';
}

export const BackupScanPage: React.FC<BackupScanPageProps> = ({ lang }) => {
  const [apps, setApps] = useState<AdobeAppInfo[]>([]);
  const [selectedApp, setSelectedApp] = useState<AdobeAppId>('premiere');
  const [summary, setSummary] = useState<ScanSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCategories, setSelectedCategories] = useState<Set<CategoryId>>(new Set());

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
  }, []);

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

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-6 py-6">
      {/* Seletor de Aplicativo Adobe */}
      <section className="rounded-lg border border-spectrum-border bg-spectrum-surface p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F5F5F5]">
            <Layers className="h-4 w-4 text-spectrum-accent" />
            <span>{lang === 'pt-BR' ? 'Aplicativo Adobe' : 'Adobe Application'}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void runScan(selectedApp, summary?.activeVersion, summary?.activeProfile?.name)}
              className="inline-flex items-center gap-1.5 rounded-md border border-spectrum-border bg-spectrum-canvas px-3 py-1.5 text-xs font-medium text-[#F5F5F5] hover:border-spectrum-accent"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              {lang === 'pt-BR' ? 'Verificar novamente' : 'Scan again'}
            </button>
            <button
              type="button"
              onClick={() => void handleManualFolder()}
              className="inline-flex items-center gap-1.5 rounded-md border border-spectrum-border bg-spectrum-canvas px-3 py-1.5 text-xs font-medium text-[#F5F5F5] hover:border-spectrum-accent"
            >
              <FolderSearch className="h-3.5 w-3.5" />
              {lang === 'pt-BR' ? 'Selecionar pasta manualmente' : 'Select folder manually'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {apps.map((app) => (
            <button
              key={app.id}
              type="button"
              disabled={!app.available}
              onClick={() => {
                setSelectedApp(app.id);
                void runScan(app.id);
              }}
              className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedApp === app.id
                  ? 'border-spectrum-accent bg-spectrum-accent/15 text-[#F5F5F5]'
                  : app.available
                    ? 'border-spectrum-border bg-spectrum-canvas text-[#B3B3B3] hover:border-spectrum-accent'
                    : 'cursor-not-allowed border-spectrum-border/60 bg-spectrum-canvas/40 text-[#808080]'
              }`}
            >
              <span>{app.name}</span>
              {!app.available && (
                <span className="rounded bg-spectrum-elevated px-1.5 py-0.5 text-[10px]">
                  {lang === 'pt-BR' ? 'Em breve' : 'Soon'}
                </span>
              )}
            </button>
          ))}
        </div>
      </section>

      {/* Estado de carregamento ou Vazio */}
      {!loading && summary && summary.installations.length === 0 ? (
        <section className="rounded-lg border border-spectrum-border bg-spectrum-surface p-8 text-center">
          <FolderSearch className="mx-auto mb-3 h-10 w-10 text-[#808080]" />
          <h3 className="text-base font-semibold text-[#F5F5F5]">
            {lang === 'pt-BR'
              ? 'Nenhuma instalação v24.x+ encontrada automaticamente'
              : 'No v24.x+ installation detected automatically'}
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-[#B3B3B3]">
            {lang === 'pt-BR'
              ? 'Verifique se o Adobe Premiere Pro foi aberto ao menos uma vez neste usuário ou selecione a pasta de perfil manualmente.'
              : 'Verify that Adobe Premiere Pro has been launched at least once for this user, or select a profile folder manually.'}
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => void runScan(selectedApp)}
              className="rounded-md bg-spectrum-accent px-4 py-2 text-xs font-medium text-white hover:bg-spectrum-accent-hover"
            >
              {lang === 'pt-BR' ? 'Verificar novamente' : 'Scan again'}
            </button>
            <button
              type="button"
              onClick={() => void handleManualFolder()}
              className="rounded-md border border-spectrum-border bg-spectrum-canvas px-4 py-2 text-xs font-medium text-[#F5F5F5] hover:border-spectrum-accent"
            >
              {lang === 'pt-BR' ? 'Selecionar pasta manualmente' : 'Select folder manually'}
            </button>
          </div>
        </section>
      ) : (
        summary && (
          <>
            {/* Seletor de Versão & Perfil */}
            <section className="grid gap-4 rounded-lg border border-spectrum-border bg-spectrum-surface p-4 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#B3B3B3]">
                  {lang === 'pt-BR' ? 'Versão detectada' : 'Detected version'}
                </label>
                <select
                  value={summary.activeVersion || ''}
                  onChange={(e) => void runScan(selectedApp, e.target.value)}
                  className="w-full rounded-md border border-spectrum-border bg-spectrum-canvas px-3 py-2 text-sm text-[#F5F5F5]"
                >
                  {summary.installations.map((inst) => (
                    <option key={inst.version} value={inst.version}>
                      {inst.version} ({inst.profiles.length}{' '}
                      {lang === 'pt-BR' ? 'perfil(is)' : 'profile(s)'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#B3B3B3]">
                  {lang === 'pt-BR' ? 'Perfil (Profile-*)' : 'Profile (Profile-*)'}
                </label>
                <select
                  value={summary.activeProfile?.name || ''}
                  onChange={(e) =>
                    void runScan(selectedApp, summary.activeVersion, e.target.value)
                  }
                  className="w-full rounded-md border border-spectrum-border bg-spectrum-canvas px-3 py-2 text-sm text-[#F5F5F5]"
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
                  <span className="truncate font-mono text-xs text-[#B3B3B3]">
                    {summary.activeProfile.path}
                  </span>
                  <button
                    type="button"
                    onClick={() => void window.maeApi.openPath(summary.activeProfile!.path)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded border border-spectrum-border px-2.5 py-1 text-xs text-[#F5F5F5] hover:border-spectrum-accent"
                  >
                    <FolderOpen className="h-3.5 w-3.5" />
                    {lang === 'pt-BR' ? 'Abrir pasta' : 'Open folder'}
                  </button>
                </div>
              )}
            </section>

            {/* Checklist Granular */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#F5F5F5]">
                  {lang === 'pt-BR' ? 'Checklist granular de customizações' : 'Granular customization checklist'}
                </h3>
                <span className="text-xs text-[#B3B3B3]">
                  {selectedCategories.size}/{summary.categories.length}{' '}
                  {lang === 'pt-BR' ? 'categorias selecionadas' : 'categories selected'}
                </span>
              </div>

              <div className="space-y-2.5">
                {summary.categories.map((cat) => (
                  <CategoryCheckCard
                    key={cat.categoryId}
                    category={cat}
                    checked={selectedCategories.has(cat.categoryId)}
                    onToggle={toggleCategory}
                    onOpenPath={(p) => void window.maeApi.openPath(p)}
                    lang={lang}
                  />
                ))}
              </div>
            </section>

            {/* Barra de Resumo */}
            <footer className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-spectrum-border bg-spectrum-surface px-4 py-3">
              <div className="text-xs text-[#B3B3B3]">
                {lang === 'pt-BR' ? 'Total selecionado:' : 'Selected total:'}{' '}
                <strong className="text-[#F5F5F5]">
                  {totals.files} {lang === 'pt-BR' ? 'arquivos' : 'files'} ({formatBytes(totals.bytes)})
                </strong>
              </div>
              <span className="text-xs text-[#808080]">
                {lang === 'pt-BR'
                  ? 'Exportação em pasta aberta e .maebackup entra na próxima entrega (FEAT-002).'
                  : 'Open folder and .maebackup export coming in the next release (FEAT-002).'}
              </span>
            </footer>
          </>
        )
      )}
    </main>
  );
};
