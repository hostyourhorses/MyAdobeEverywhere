import React from 'react';
import { ChevronRight } from 'lucide-react';
import { CategoryId, CategoryScanResult, CompatibilityStatus } from '../../core/types';
import { useI18n } from '../i18n';
import { formatBytes } from '../utils/format';
import { CompatBadge } from './CompatBadge';

interface CategoryCheckCardProps {
  category: CategoryScanResult;
  checked: boolean;
  compatibilityOverride?: CompatibilityStatus;
  onToggle: (id: CategoryId) => void;
  onInspect: () => void;
}

export const CategoryCheckCard: React.FC<CategoryCheckCardProps> = ({
  category,
  checked,
  compatibilityOverride,
  onToggle,
  onInspect
}) => {
  const { t } = useI18n();
  const catText = t.categories[category.categoryId];
  const effectiveCompatibility = compatibilityOverride ?? category.compatibility;

  return (
    <div
      className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 transition-colors ${
        checked
          ? 'border-spectrum-accent bg-spectrum-surface'
          : 'border-spectrum-border bg-spectrum-surface/60 hover:bg-spectrum-elevated/60'
      }`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <input
          type="checkbox"
          checked={checked}
          aria-label={catText.name}
          onChange={() => onToggle(category.categoryId)}
          className="size-4 shrink-0 cursor-pointer rounded border-spectrum-border bg-spectrum-canvas text-spectrum-accent focus:ring-spectrum-accent"
        />
        <CompatBadge status={effectiveCompatibility} compact />
        <button
          type="button"
          onClick={onInspect}
          title={catText.name}
          className="min-w-0 flex-1 truncate text-left text-sm font-medium text-spectrum-text-primary transition-colors hover:text-spectrum-accent-text"
        >
          {catText.name}
        </button>
      </div>

      <button
        type="button"
        onClick={onInspect}
        aria-label={t.card.showPaths}
        title={t.card.showPaths}
        className="flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[11px] tabular-nums text-spectrum-text-muted transition-colors hover:bg-spectrum-elevated hover:text-spectrum-text-primary"
      >
        <span>{formatBytes(category.totalBytes)}</span>
        <ChevronRight aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
};
