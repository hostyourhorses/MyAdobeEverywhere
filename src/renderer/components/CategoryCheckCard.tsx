import React, { useState } from 'react';
import { ChevronDown, ChevronRight, FolderOpen, ShieldAlert } from 'lucide-react';
import { CategoryId, CategoryScanResult, CompatibilityStatus } from '../../core/types';

interface CategoryCheckCardProps {
  category: CategoryScanResult;
  checked: boolean;
  onToggle: (id: CategoryId) => void;
  onOpenPath: (path: string) => void;
  lang: 'pt-BR' | 'en-US';
}

const CATEGORY_LABELS: Record<CategoryId, { pt: string; en: string }> = {
  workspaces: { pt: 'Workspaces (Layouts)', en: 'Workspaces (Layouts)' },
  shortcuts: { pt: 'Atalhos de Teclado (.kys)', en: 'Keyboard Shortcuts (.kys)' },
  'effect-presets': { pt: 'Effect Presets (.prfpset)', en: 'Effect Presets (.prfpset)' },
  'sequence-presets': { pt: 'Sequence Presets (.sqpreset)', en: 'Sequence Presets (.sqpreset)' },
  'export-presets': { pt: 'Export / AME Presets (.epr)', en: 'Export / AME Presets (.epr)' },
  mogrts: { pt: 'Motion Graphics Templates (.mogrt)', en: 'Motion Graphics Templates (.mogrt)' },
  luts: { pt: 'LUTs (.cube / .look)', en: 'LUTs (.cube / .look)' },
  'labels-prefs': { pt: 'Label Colors & Preferências', en: 'Label Colors & Preferences' },
  'cep-extensions': { pt: 'Extensões CEP 12', en: 'CEP 12 Extensions' },
  'uxp-plugins': { pt: 'Extensões UXP v5', en: 'UXP v5 Extensions' },
  'native-plugins': { pt: 'Plugins Nativos (MediaCore / VST3 / AU)', en: 'Native Plugins (MediaCore / VST3 / AU)' },
  'user-fonts': { pt: 'Fontes do Usuário (Opcional)', en: 'User Fonts (Optional)' }
};

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, idx);
  return `${value.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

function getCompatibilityBadge(
  status: CompatibilityStatus,
  lang: 'pt-BR' | 'en-US'
): { label: string; className: string } {
  switch (status) {
    case 'portable':
      return {
        label: lang === 'pt-BR' ? 'Portável' : 'Portable',
        className: 'bg-spectrum-ok-bg text-spectrum-ok border-spectrum-ok/30'
      };
    case 'needs-transform':
      return {
        label: lang === 'pt-BR' ? 'Requer conversão' : 'Needs conversion',
        className: 'bg-spectrum-warn-bg text-spectrum-warn border-spectrum-warn/30'
      };
    case 'warning-native-binary':
      return {
        label: lang === 'pt-BR' ? 'Alerta binário nativo' : 'Native binary warning',
        className: 'bg-spectrum-warn-bg text-spectrum-warn border-spectrum-warn/30'
      };
    case 'inventory-only':
      return {
        label: lang === 'pt-BR' ? 'Somente inventário (cross-OS)' : 'Inventory only (cross-OS)',
        className: 'bg-spectrum-info-bg text-spectrum-info border-spectrum-info/30'
      };
  }
}

export const CategoryCheckCard: React.FC<CategoryCheckCardProps> = ({
  category,
  checked,
  onToggle,
  onOpenPath,
  lang
}) => {
  const [expanded, setExpanded] = useState(false);
  const badge = getCompatibilityBadge(category.compatibility, lang);
  const title = lang === 'pt-BR' ? CATEGORY_LABELS[category.categoryId].pt : CATEGORY_LABELS[category.categoryId].en;
  const cepWithBinaries = (category.cepExtensions || []).filter((e) => e.nativeBinaries.length > 0);

  return (
    <div
      className={`rounded-lg border transition-colors ${
        checked
          ? 'border-spectrum-accent bg-spectrum-surface'
          : 'border-spectrum-border bg-spectrum-surface/70 hover:bg-spectrum-elevated/60'
      }`}
    >
      <div className="flex items-start justify-between gap-3 p-3.5">
        <label className="flex flex-1 cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={checked}
            onChange={() => onToggle(category.categoryId)}
            className="mt-1 h-4 w-4 rounded border-spectrum-border bg-spectrum-canvas text-spectrum-accent focus:ring-spectrum-accent"
          />
          <div className="flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-[#F5F5F5]">{title}</span>
              <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${badge.className}`}>
                {badge.label}
              </span>
              {category.hasSystemPaths && (
                <span className="inline-flex items-center gap-1 rounded-full border border-spectrum-warn/30 bg-spectrum-warn-bg px-2 py-0.5 text-[11px] font-medium text-spectrum-warn">
                  <ShieldAlert className="h-3 w-3" />
                  {lang === 'pt-BR' ? 'Inclui pasta de Sistema' : 'Includes System path'}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-[#B3B3B3]">
              <span>
                {category.fileCount}{' '}
                {lang === 'pt-BR'
                  ? category.fileCount === 1
                    ? 'arquivo'
                    : 'arquivos'
                  : category.fileCount === 1
                    ? 'file'
                    : 'files'}
              </span>
              <span>{formatBytes(category.totalBytes)}</span>
              <span className="text-[#808080]">
                {lang === 'pt-BR' ? 'Escopo:' : 'Scope:'}{' '}
                {category.scope === 'system'
                  ? lang === 'pt-BR'
                    ? 'Sistema'
                    : 'System'
                  : lang === 'pt-BR'
                    ? 'Usuário'
                    : 'User'}
              </span>
            </div>

            {cepWithBinaries.length > 0 && (
              <p className="text-xs text-spectrum-warn">
                {lang === 'pt-BR'
                  ? `${cepWithBinaries.length} extensão(ões) CEP com binários nativos detectados.`
                  : `${cepWithBinaries.length} CEP extension(s) with native binaries detected.`}
              </p>
            )}
          </div>
        </label>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="rounded p-1 text-[#808080] hover:bg-spectrum-elevated hover:text-[#F5F5F5]"
          aria-label={lang === 'pt-BR' ? 'Mostrar caminhos' : 'Show paths'}
        >
          {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </button>
      </div>

      {expanded && (
        <div className="border-t border-spectrum-border bg-spectrum-canvas/60 px-4 py-2.5 text-xs">
          <p className="mb-1.5 font-medium text-[#B3B3B3]">
            {lang === 'pt-BR' ? 'Caminhos monitorados:' : 'Monitored paths:'}
          </p>
          <ul className="space-y-1">
            {category.paths.map((targetPath) => (
              <li key={targetPath} className="flex items-center justify-between gap-2 font-mono text-[11px] text-[#B3B3B3]">
                <span className="truncate">{targetPath}</span>
                <button
                  type="button"
                  onClick={() => onOpenPath(targetPath)}
                  className="inline-flex shrink-0 items-center gap-1 rounded border border-spectrum-border px-2 py-0.5 text-[11px] text-[#F5F5F5] hover:border-spectrum-accent"
                >
                  <FolderOpen className="h-3 w-3" />
                  {lang === 'pt-BR' ? 'Abrir' : 'Open'}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
