import React, { useEffect, useState } from 'react';
import {
  Archive,
  BookmarkPlus,
  CheckCircle2,
  FileText,
  FolderOpen,
  FolderOutput,
  Loader2,
  X
} from 'lucide-react';
import {
  BackupFormat,
  BackupProgress,
  BackupResult,
  BatchBackupResult
} from '../../core/types';
import { useI18n } from '../i18n';
import { formatBytes } from '../utils/format';
import { ErrorMessage } from './ErrorMessage';

export type ExportModalMode = 'single' | 'batch';

interface BackupExportModalProps {
  open: boolean;
  mode: ExportModalMode;
  appName: string;
  selectedCount: number;
  totalFiles: number;
  totalBytes: number;
  backupFormat: BackupFormat;
  onFormatChange: (format: BackupFormat) => void;
  exporting: boolean;
  progress: BackupProgress | null;
  backupResult: BackupResult | null;
  batchResult: BatchBackupResult | null;
  exportError: unknown;
  onStartExport: () => void;
  onClose: () => void;
  onOpenDestination: (targetPath: string) => void;
  onSavePreset?: (name: string) => void;
}

export const BackupExportModal: React.FC<BackupExportModalProps> = ({
  open,
  mode,
  appName,
  selectedCount,
  totalFiles,
  totalBytes,
  backupFormat,
  onFormatChange,
  exporting,
  progress,
  backupResult,
  batchResult,
  exportError,
  onStartExport,
  onClose,
  onOpenDestination,
  onSavePreset
}) => {
  const { t } = useI18n();
  const [presetName, setPresetName] = useState('');
  const [presetSaved, setPresetSaved] = useState(false);

  useEffect(() => {
    if (!open) {
      setPresetName('');
      setPresetSaved(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !exporting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, exporting, onClose]);

  if (!open) return null;

  const progressPercent =
    progress && progress.total > 0 ? Math.round((progress.current / progress.total) * 100) : 0;

  const phaseLabel =
    progress?.phase === 'hashing'
      ? t.backup.phaseHashing
      : progress?.phase === 'writing'
        ? t.backup.phaseWriting
        : t.backup.phaseCollecting;

  const isDone = Boolean(backupResult || batchResult);
  const hasError = exportError !== null;
  const isConfig = !exporting && !isDone && !hasError;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-[1px]"
      onClick={() => {
        if (!exporting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="backup-export-modal-title"
        className="w-full max-w-lg rounded-xl border border-spectrum-border bg-spectrum-surface p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="backup-export-modal-title"
              className="text-base font-semibold text-spectrum-text-primary"
            >
              {mode === 'batch' ? t.backup.modalTitleBatch : t.backup.modalTitleSingle}
            </h2>
            <p className="mt-0.5 text-xs text-spectrum-text-secondary">
              {mode === 'batch'
                ? t.backup.modalSummaryBatch
                : t.backup.modalSummarySingle(
                    appName,
                    selectedCount,
                    t.common.files(totalFiles),
                    formatBytes(totalBytes)
                  )}
            </p>
          </div>

          {!exporting && (
            <button
              type="button"
              onClick={onClose}
              aria-label={t.common.close}
              className="rounded-md p-1 text-spectrum-text-secondary transition-colors hover:bg-spectrum-elevated hover:text-spectrum-text-primary"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        {/* Estado 1: Configuração do formato */}
        {isConfig && (
          <div className="mt-5 space-y-5">
            <fieldset className="space-y-2">
              <legend className="text-xs font-medium text-spectrum-text-secondary">
                {t.backup.formatLegend}
              </legend>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  aria-pressed={backupFormat === 'folder'}
                  onClick={() => onFormatChange('folder')}
                  className={`flex flex-col items-start rounded-lg border p-3 text-left text-xs transition-colors ${
                    backupFormat === 'folder'
                      ? 'border-spectrum-accent bg-spectrum-accent/15 text-spectrum-text-primary'
                      : 'border-spectrum-border bg-spectrum-canvas text-spectrum-text-secondary hover:border-spectrum-accent/60'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium">
                    <FolderOutput aria-hidden="true" className="size-4 text-spectrum-accent-text" />
                    {t.backup.formatFolder}
                  </span>
                  <span className="mt-1 text-spectrum-text-muted">{t.backup.formatFolderHint}</span>
                </button>

                <button
                  type="button"
                  aria-pressed={backupFormat === 'archive'}
                  onClick={() => onFormatChange('archive')}
                  className={`flex flex-col items-start rounded-lg border p-3 text-left text-xs transition-colors ${
                    backupFormat === 'archive'
                      ? 'border-spectrum-accent bg-spectrum-accent/15 text-spectrum-text-primary'
                      : 'border-spectrum-border bg-spectrum-canvas text-spectrum-text-secondary hover:border-spectrum-accent/60'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium">
                    <Archive aria-hidden="true" className="size-4 text-spectrum-accent-text" />
                    {t.backup.formatArchive}
                  </span>
                  <span className="mt-1 text-spectrum-text-muted">{t.backup.formatArchiveHint}</span>
                </button>
              </div>
            </fieldset>

            <div className="flex items-center justify-end gap-2 border-t border-spectrum-border pt-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-spectrum-border bg-spectrum-canvas px-4 py-2 text-sm font-medium text-spectrum-text-primary transition-colors hover:bg-spectrum-elevated"
              >
                {t.common.close}
              </button>
              <button
                type="button"
                onClick={onStartExport}
                className="rounded-md bg-spectrum-accent px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-spectrum-accent-hover"
              >
                {t.backup.modalStartCta}
              </button>
            </div>
          </div>
        )}

        {/* Estado 2: Processando (visão centralizada) */}
        {exporting && (
          <div className="mt-6 space-y-4 py-2 text-center">
            <Loader2
              aria-hidden="true"
              className="mx-auto size-9 animate-spin text-spectrum-accent-text"
            />
            <div>
              <p className="text-sm font-semibold text-spectrum-text-primary">
                {t.backup.modalProcessingTitle}
              </p>
              <p className="mt-1 text-xs text-spectrum-text-secondary">{phaseLabel}</p>
            </div>

            <div className="space-y-1.5 rounded-lg border border-spectrum-border bg-spectrum-canvas p-3 text-xs">
              <div className="flex justify-between tabular-nums text-spectrum-text-secondary">
                <span>{progressPercent}%</span>
                <span>
                  {progress ? `${progress.current}/${progress.total}` : '—'}
                </span>
              </div>
              <div
                role="progressbar"
                aria-label={t.backup.progressAria}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progressPercent}
                className="h-2 w-full overflow-hidden rounded-full bg-spectrum-elevated"
              >
                <div
                  className="h-full bg-spectrum-accent transition-all"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              {progress?.currentFile && (
                <p
                  className="truncate pt-1 text-left font-mono text-[11px] text-spectrum-text-muted"
                  title={progress.currentFile}
                >
                  {progress.currentFile}
                </p>
              )}
            </div>

            <p className="text-xs text-spectrum-text-muted">{t.backup.modalProcessingHint}</p>
          </div>
        )}

        {/* Estado 3: Erro */}
        {!exporting && hasError && (
          <div className="mt-5 space-y-4">
            <ErrorMessage title={t.backup.errorTitle} error={exportError} />
            <div className="flex items-center justify-end gap-2 border-t border-spectrum-border pt-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-spectrum-border bg-spectrum-canvas px-4 py-2 text-sm font-medium text-spectrum-text-primary hover:bg-spectrum-elevated"
              >
                {t.common.close}
              </button>
              <button
                type="button"
                onClick={onStartExport}
                className="rounded-md bg-spectrum-accent px-4 py-2 text-sm font-medium text-white hover:bg-spectrum-accent-hover"
              >
                {t.backup.modalRetry}
              </button>
            </div>
          </div>
        )}

        {/* Estado 4: Sucesso (individual ou lote) */}
        {!exporting && isDone && (
          <div role="status" className="mt-5 space-y-4">
            <div className="rounded-lg border border-spectrum-ok/40 bg-spectrum-ok-bg p-4 text-center">
              <CheckCircle2
                aria-hidden="true"
                className="mx-auto mb-2 size-9 text-spectrum-ok-text"
              />
              {batchResult ? (
                <>
                  <p className="text-sm font-semibold text-spectrum-text-primary">
                    {t.backup.batchSuccessTitle}
                  </p>
                  <p className="mt-1 text-xs tabular-nums text-spectrum-text-secondary">
                    {t.backup.batchSuccessBody(
                      batchResult.results.length,
                      batchResult.totalFiles,
                      formatBytes(batchResult.totalBytes)
                    )}
                  </p>
                  <p className="mt-2 truncate rounded bg-spectrum-canvas/70 px-2.5 py-1.5 font-mono text-xs text-spectrum-text-secondary" title={batchResult.batchDir}>
                    {batchResult.batchDir}
                  </p>
                </>
              ) : (
                backupResult && (
                  <>
                    <p className="text-sm font-semibold text-spectrum-text-primary">
                      {t.backup.successTitle}
                    </p>
                    <p className="mt-1 text-xs tabular-nums text-spectrum-text-secondary">
                      {t.backup.successBody(
                        t.common.files(backupResult.totalFiles),
                        formatBytes(backupResult.totalBytes)
                      )}
                    </p>
                    <p className="mt-2 truncate rounded bg-spectrum-canvas/70 px-2.5 py-1.5 font-mono text-xs text-spectrum-text-secondary" title={backupResult.outputPath}>
                      {backupResult.outputPath}
                    </p>
                    <p className="mt-2 text-xs text-spectrum-text-secondary">
                      {t.backup.successTip}
                    </p>
                  </>
                )
              )}
            </div>

            {mode === 'single' && onSavePreset && (
              <div className="flex flex-wrap items-center gap-2 rounded-lg border border-spectrum-border bg-spectrum-canvas/60 p-2.5">
                <input
                  type="text"
                  value={presetName}
                  onChange={(e) => {
                    setPresetName(e.target.value);
                    setPresetSaved(false);
                  }}
                  placeholder={t.backup.savePresetPlaceholder}
                  className="min-w-0 flex-1 rounded-md border border-spectrum-border bg-spectrum-surface px-2.5 py-1.5 text-xs text-spectrum-text-primary placeholder:text-spectrum-text-muted"
                />
                <button
                  type="button"
                  disabled={!presetName.trim()}
                  onClick={() => {
                    onSavePreset(presetName.trim());
                    setPresetSaved(true);
                  }}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-spectrum-border bg-spectrum-surface px-3 py-1.5 text-xs font-medium text-spectrum-text-primary transition-colors hover:border-spectrum-accent disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <BookmarkPlus aria-hidden="true" className="size-3.5 text-spectrum-accent-text" />
                  {presetSaved ? t.backup.savePresetDone : t.backup.savePreset}
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-spectrum-border pt-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-spectrum-border bg-spectrum-canvas px-4 py-2 text-sm font-medium text-spectrum-text-primary hover:bg-spectrum-elevated"
              >
                {t.common.close}
              </button>
              {backupResult?.reportHtmlPath && (
                <button
                  type="button"
                  onClick={() => onOpenDestination(backupResult.reportHtmlPath!)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-spectrum-border bg-spectrum-canvas px-4 py-2 text-sm font-medium text-spectrum-text-primary hover:border-spectrum-accent"
                >
                  <FileText aria-hidden="true" className="size-4 text-spectrum-accent-text" />
                  {t.backup.openReport}
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  onOpenDestination(
                    batchResult ? batchResult.batchDir : backupResult!.outputPath
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-md bg-spectrum-accent px-4 py-2 text-sm font-medium text-white hover:bg-spectrum-accent-hover"
              >
                <FolderOpen aria-hidden="true" className="size-4" />
                {t.common.openDestination}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
