import React, { useId, useState } from 'react';
import { ChevronDown, ChevronRight, FolderOpen, ShieldAlert } from 'lucide-react';
import { CategoryId, CategoryScanResult } from '../../core/types';
import { useI18n } from '../i18n';
import { formatBytes } from '../utils/format';
import { CompatBadge } from './CompatBadge';

interface CategoryCheckCardProps {
  category: CategoryScanResult;
  checked: boolean;
  onToggle: (id: CategoryId) => void;
  onOpenPath: (path: string) => void;
}

export const CategoryCheckCard: React.FC<CategoryCheckCardProps> = ({
  category,
  checked,
  onToggle,
  onOpenPath
}) => {
  const { t } = useI18n();
  const [expanded, setExpanded] = useState(false);
  const pathsId = useId();
  const catText = t.categories[category.categoryId];
  const cepWithBinaries = (category.cepExtensions || []).filter((e) => e.nativeBinaries.length > 0);

  return (
    <div
      className={`flex h-full flex-col rounded-lg border transition-colors ${
        checked
          ? 'border-spectrum-accent bg-spectrum-surface'
          : 'border-spectrum-border bg-spectrum-surface/60 hover:bg-spectrum-elevated/60'
      }`}
    >
      <div className="flex flex-1 items-start justify-between gap-2 p-3">
        <label className="flex h-full min-w-0 flex-1 cursor-pointer items-start gap-2.5">
          <input
            type="checkbox"
            checked={checked}
            onChange={() => onToggle(category.categoryId)}
            className="mt-0.5 size-4 shrink-0 rounded border-spectrum-border bg-spectrum-canvas text-spectrum-accent focus:ring-spectrum-accent"
          />
          <div className="flex h-full min-w-0 flex-1 flex-col gap-1.5">
            <span
              className="block truncate text-sm font-medium leading-tight text-spectrum-text-primary"
              title={catText.name}
            >
              {catText.name}
            </span>

            <div className="flex flex-wrap items-center gap-1.5">
              <CompatBadge status={category.compatibility} />
              {category.hasSystemPaths && (
                <span className="inline-flex items-center gap-1 rounded-full border border-spectrum-warn/40 bg-spectrum-warn-bg px-2 py-0.5 text-[11px] font-medium text-spectrum-warn">
                  <ShieldAlert aria-hidden="true" className="size-3" />
                  {t.card.systemPath}
                </span>
              )}
            </div>

            <p
              className="line-clamp-2 text-xs leading-snug text-spectrum-text-secondary"
              title={catText.description}
            >
              {catText.description}
            </p>

            {cepWithBinaries.length > 0 && (
              <p
                className="line-clamp-1 text-[11px] leading-snug text-spectrum-warn"
                title={t.card.cepWarning(cepWithBinaries.length)}
              >
                {t.card.cepWarning(cepWithBinaries.length)}
              </p>
            )}

            <div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-0.5 pt-1 text-[11px] tabular-nums text-spectrum-text-secondary">
              <span>{t.common.files(category.fileCount)}</span>
              <span>•</span>
              <span>{formatBytes(category.totalBytes)}</span>
              <span>•</span>
              <span className="text-spectrum-text-muted">
                {category.scope === 'system' ? t.card.scopeSystem : t.card.scopeUser}
              </span>
            </div>
          </div>
        </label>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          aria-controls={pathsId}
          aria-label={expanded ? t.card.hidePaths : t.card.showPaths}
          title={expanded ? t.card.hidePaths : t.card.showPaths}
          className="shrink-0 rounded p-1 text-spectrum-text-muted hover:bg-spectrum-elevated hover:text-spectrum-text-primary"
        >
          {expanded ? (
            <ChevronDown aria-hidden="true" className="size-4" />
          ) : (
            <ChevronRight aria-hidden="true" className="size-4" />
          )}
        </button>
      </div>

      {expanded && (
        <div
          id={pathsId}
          className="border-t border-spectrum-border bg-spectrum-canvas/60 px-3 py-2 text-xs"
        >
          <p className="mb-1 font-medium text-spectrum-text-secondary">{t.card.pathsTitle}:</p>
          <ul className="space-y-1">
            {category.paths.map((targetPath) => (
              <li
                key={targetPath}
                className="flex items-center justify-between gap-2 font-mono text-[11px] text-spectrum-text-secondary"
              >
                <span className="truncate" title={targetPath}>
                  {targetPath}
                </span>
                <button
                  type="button"
                  onClick={() => onOpenPath(targetPath)}
                  className="inline-flex shrink-0 items-center gap-1 rounded border border-spectrum-border px-1.5 py-0.5 text-[11px] text-spectrum-text-primary hover:border-spectrum-accent"
                >
                  <FolderOpen aria-hidden="true" className="size-3" />
                  {t.common.open}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
