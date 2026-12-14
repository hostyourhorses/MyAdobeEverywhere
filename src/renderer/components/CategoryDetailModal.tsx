import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  ShieldAlert,
  X
} from 'lucide-react';
import {
  CategoryId,
  CategoryScanResult,
  CompatibilityStatus
} from '../../core/types';
import { useI18n } from '../i18n';
import { formatBytes } from '../utils/format';
import { CompatBadge } from './CompatBadge';

interface CategoryDetailModalProps {
  categories: CategoryScanResult[];
  activeIndex: number | null;
  selectedCategories: Set<CategoryId>;
  excludedPaths: Set<string>;
  sameOs: boolean;
  onSelectIndex: (index: number | null) => void;
  onToggleCategory: (id: CategoryId) => void;
  onToggleEntry: (entryPath: string) => void;
  onSetEntriesExcluded: (paths: string[], exclude: boolean) => void;
  onOpenPath: (targetPath: string) => void;
}

export const CategoryDetailModal: React.FC<CategoryDetailModalProps> = ({
  categories,
  activeIndex,
  selectedCategories,
  excludedPaths,
  sameOs,
  onSelectIndex,
  onToggleCategory,
  onToggleEntry,
  onSetEntriesExcluded,
  onOpenPath
}) => {
  const { t } = useI18n();
  const [direction, setDirection] = useState<'open' | 'next' | 'prev'>('open');
  const isOpen = activeIndex !== null && activeIndex >= 0 && activeIndex < categories.length;

  useEffect(() => {
    if (!isOpen) {
      setDirection('open');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || activeIndex === null) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onSelectIndex(null);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setDirection('prev');
        onSelectIndex((activeIndex - 1 + categories.length) % categories.length);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        setDirection('next');
        onSelectIndex((activeIndex + 1) % categories.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, activeIndex, categories.length, onSelectIndex]);

  if (!isOpen || activeIndex === null) return null;

  const category = categories[activeIndex];
  const catText = t.categories[category.categoryId];
  const isCategoryChecked = selectedCategories.has(category.categoryId);
  const effectiveCompatibility: CompatibilityStatus = sameOs
    ? 'portable'
    : category.compatibility;
  const cepWithBinaries =
    effectiveCompatibility === 'portable'
      ? []
      : (category.cepExtensions || []).filter((e) => e.nativeBinaries.length > 0);
  const entries =
    category.entries && category.entries.length > 0
      ? category.entries
      : (category.cepExtensions || []).map((ext) => ({
          name: ext.version ? `${ext.name} (v${ext.version})` : ext.name,
          path: ext.path,
          size: 0,
          isDirectory: true,
          hasNativeBinaries: ext.nativeBinaries.length > 0
        }));
  const checkedEntriesCount = entries.filter((e) => !excludedPaths.has(e.path)).length;

  const goPrev = () => {
    setDirection('prev');
    onSelectIndex((activeIndex - 1 + categories.length) % categories.length);
  };
  const goNext = () => {
    setDirection('next');
    onSelectIndex((activeIndex + 1) % categories.length);
  };

  const slideClass =
    direction === 'next'
      ? 'animate-slide-next'
      : direction === 'prev'
        ? 'animate-slide-prev'
        : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[1px]"
      onClick={() => onSelectIndex(null)}
    >
      <div className="flex w-full max-w-3xl items-center gap-2" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          onClick={goPrev}
          aria-label={t.card.prevCategory}
          title={t.card.prevCategory}
          className="flex size-10 shrink-0 items-center justify-center rounded-full border border-spectrum-border bg-spectrum-surface text-spectrum-text-primary shadow-lg transition-colors hover:border-spectrum-accent hover:bg-spectrum-elevated"
        >
          <ChevronLeft className="size-5" />
        </button>

        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="category-detail-title"
          className="animate-modal-in flex h-[560px] max-h-[84vh] min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-spectrum-border bg-spectrum-surface p-5 shadow-2xl"
        >
          <div key={category.categoryId} className={`flex min-h-0 flex-1 flex-col ${slideClass}`}>
          {/* Cabeçalho */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-spectrum-canvas px-2 py-0.5 text-[11px] font-medium tabular-nums text-spectrum-text-muted">
                  {activeIndex + 1} / {categories.length}
                </span>
                <h2
                  id="category-detail-title"
                  className="text-base font-semibold text-spectrum-text-primary"
                >
                  {catText.name}
                </h2>
              </div>
              <p className="text-xs text-spectrum-text-secondary">{catText.description}</p>
            </div>

            <button
              type="button"
              onClick={() => onSelectIndex(null)}
              aria-label={t.common.close}
              className="shrink-0 rounded-md p-1 text-spectrum-text-secondary transition-colors hover:bg-spectrum-elevated hover:text-spectrum-text-primary"
            >
              <X className="size-4" />
            </button>
          </div>

          {/* Selos, métricas e toggle da categoria */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-spectrum-border bg-spectrum-canvas/70 px-3 py-2">
            <div className="flex flex-wrap items-center gap-2">
              <CompatBadge status={effectiveCompatibility} />
              {category.hasSystemPaths && (
                <span className="inline-flex items-center gap-1 rounded-full border border-spectrum-warn/40 bg-spectrum-warn-bg px-2 py-0.5 text-xs font-medium text-spectrum-warn">
                  <ShieldAlert aria-hidden="true" className="size-3.5" />
                  {t.card.systemPath}
                </span>
              )}
              <span className="text-xs tabular-nums text-spectrum-text-secondary">
                {t.common.files(category.fileCount)} • {formatBytes(category.totalBytes)} •{' '}
                {category.scope === 'system' ? t.card.scopeSystem : t.card.scopeUser}
              </span>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-spectrum-text-primary">
              <input
                type="checkbox"
                checked={isCategoryChecked}
                onChange={() => onToggleCategory(category.categoryId)}
                className="size-4 rounded border-spectrum-border bg-spectrum-canvas text-spectrum-accent focus:ring-spectrum-accent"
              />
              <span>{t.card.includeCategory}</span>
            </label>
          </div>

          {cepWithBinaries.length > 0 && (
            <div className="mt-2.5 rounded-md border border-spectrum-warn/40 bg-spectrum-warn-bg px-3 py-2 text-xs text-spectrum-warn">
              <p className="font-medium">{t.card.cepWarning(cepWithBinaries.length)}</p>
              <p className="mt-1 text-[11px] text-spectrum-text-primary">
                {cepWithBinaries.map((ext) => ext.name).join(' • ')}
              </p>
            </div>
          )}

          {/* Lista com scroll interno dos itens encontrados (ocupa espaço restante sem mudar tamanho do modal) */}
          <div className="mt-4 flex min-h-0 flex-1 flex-col">
            <div className="mb-1.5 flex shrink-0 items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-spectrum-text-primary">
                {t.card.itemsTitle(entries.length)}
                {entries.length > 0 && isCategoryChecked && (
                  <span className="ml-1.5 font-normal tabular-nums text-spectrum-text-muted">
                    ({checkedEntriesCount}/{entries.length})
                  </span>
                )}
              </span>

              {entries.length > 0 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onSetEntriesExcluded(
                        entries.map((e) => e.path),
                        false
                      )
                    }
                    className="text-spectrum-accent-text hover:underline"
                  >
                    {t.backup.selectAll}
                  </button>
                  <span className="text-spectrum-border">|</span>
                  <button
                    type="button"
                    onClick={() =>
                      onSetEntriesExcluded(
                        entries.map((e) => e.path),
                        true
                      )
                    }
                    className="text-spectrum-text-secondary hover:text-spectrum-text-primary hover:underline"
                  >
                    {t.backup.clearSelection}
                  </button>
                </div>
              )}
            </div>

            {entries.length === 0 ? (
              <div className="flex flex-1 items-center justify-center rounded-lg border border-spectrum-border bg-spectrum-canvas/60 px-3 py-6 text-center text-xs text-spectrum-text-muted">
                {t.card.noItems}
              </div>
            ) : (
              <ul className="min-h-0 flex-1 divide-y divide-spectrum-border/60 overflow-y-auto rounded-lg border border-spectrum-border bg-spectrum-canvas/70">
                {entries.map((entry) => {
                  const isEntryChecked = isCategoryChecked && !excludedPaths.has(entry.path);
                  return (
                    <li key={entry.path} className="px-3 py-2">
                      <label className="flex cursor-pointer items-center justify-between gap-3">
                        <span className="flex min-w-0 items-center gap-2.5">
                          <input
                            type="checkbox"
                            disabled={!isCategoryChecked}
                            checked={isEntryChecked}
                            onChange={() => onToggleEntry(entry.path)}
                            className="size-3.5 shrink-0 rounded border-spectrum-border bg-spectrum-canvas text-spectrum-accent focus:ring-spectrum-accent disabled:opacity-40"
                          />
                          <span
                            className={`truncate text-xs ${
                              isEntryChecked
                                ? 'text-spectrum-text-primary'
                                : 'text-spectrum-text-muted line-through'
                            }`}
                            title={entry.path}
                          >
                            {entry.name}
                          </span>
                          {entry.hasNativeBinaries && (
                            <span className="shrink-0 rounded-full border border-spectrum-warn/40 bg-spectrum-warn-bg px-2 py-0.5 text-[10px] font-medium text-spectrum-warn">
                              {t.card.nativeBinariesTag}
                            </span>
                          )}
                        </span>
                        <span className="shrink-0 text-[11px] tabular-nums text-spectrum-text-muted">
                          {entry.size > 0 ? formatBytes(entry.size) : '—'}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Pastas verificadas */}
          {category.paths.length > 0 && (
            <div className="mt-4 shrink-0 border-t border-spectrum-border pt-3 text-xs">
              <p className="mb-1.5 font-medium text-spectrum-text-secondary">
                {t.card.pathsTitle}:
              </p>
              <ul className="max-h-20 space-y-1 overflow-y-auto">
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
                      className="inline-flex shrink-0 items-center gap-1 rounded border border-spectrum-border px-2 py-0.5 text-[11px] text-spectrum-text-primary hover:border-spectrum-accent"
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
        </div>

        <button
          type="button"
          onClick={goNext}
          aria-label={t.card.nextCategory}
          title={t.card.nextCategory}
          className="flex size-10 shrink-0 items-center justify-center rounded-full border border-spectrum-border bg-spectrum-surface text-spectrum-text-primary shadow-lg transition-colors hover:border-spectrum-accent hover:bg-spectrum-elevated"
        >
          <ChevronRight className="size-5" />
        </button>
      </div>
    </div>
  );
};
