import React, { useEffect, useId, useState } from 'react';
import { History, RotateCcw, Trash2 } from 'lucide-react';
import type { RunningAdobeProcess } from '../../core/systemTools';
import type { RestoreProgress, RollbackRecord } from '../../core/types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ErrorMessage } from '../components/ErrorMessage';
import { OpenAppsBanner } from '../components/OpenAppsBanner';
import type { AppView } from '../components/TopBar';
import { useI18n } from '../i18n';
import { formatBytes, formatDateTime, prettySourceSummary } from '../utils/format';

interface RollbackPageProps {
  onNavigate: (view: AppView) => void;
}

type PendingAction = { kind: 'undo' | 'delete'; record: RollbackRecord };

export const RollbackPage: React.FC<RollbackPageProps> = ({ onNavigate }) => {
  const { t, lang } = useI18n();
  const retentionSelectId = useId();
  const [records, setRecords] = useState<RollbackRecord[]>([]);
  const [runningProcesses, setRunningProcesses] = useState<RunningAdobeProcess[]>([]);
  const [totalBytes, setTotalBytes] = useState(0);
  const [maxRollbacks, setMaxRollbacks] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<unknown>(null);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [busy, setBusy] = useState(false);
  const [rollbackProgress, setRollbackProgress] = useState<RestoreProgress | null>(null);

  const load = async () => {
    const [list, procs, meta] = await Promise.all([
      window.maeApi.listRollbacks(),
      window.maeApi.checkRunningProcesses(),
      window.maeApi.getRollbacksMeta()
    ]);
    setRecords(list);
    setRunningProcesses(procs);
    setTotalBytes(meta.totalBytes);
    setMaxRollbacks(meta.maxRollbacks);
  };

  const handleRetentionChange = async (value: number) => {
    const meta = await window.maeApi.setRollbackRetention(value);
    setMaxRollbacks(meta.maxRollbacks);
    setTotalBytes(meta.totalBytes);
    const list = await window.maeApi.listRollbacks();
    setRecords(list);
  };

  useEffect(() => {
    void load();
    return window.maeApi.onRollbackProgress(setRollbackProgress);
  }, []);

  const handleConfirm = async () => {
    if (!pending) return;
    const { kind, record } = pending;
    setPending(null);
    setActionError(null);
    setMessage(null);
    setBusy(true);
    setRollbackProgress(null);
    try {
      if (kind === 'undo') {
        await window.maeApi.rollbackRestore(record.id);
        setMessage(t.history.undone(formatDateTime(record.createdAt, lang)));
      } else {
        await window.maeApi.deleteRollback(record.id);
      }
      await load();
    } catch (err) {
      setActionError(err);
    } finally {
      setBusy(false);
      setRollbackProgress(null);
    }
  };

  const pendingDate = pending ? formatDateTime(pending.record.createdAt, lang) : '';

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-6 py-6">
      <OpenAppsBanner processes={runningProcesses} onRecheck={() => void load()} />

      <section className="space-y-4 rounded-lg border border-spectrum-border bg-spectrum-surface p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="flex items-center gap-2 text-balance text-base font-semibold text-spectrum-text-primary">
              <History aria-hidden="true" className="size-5 text-spectrum-accent-text" />
              <span>{t.history.title}</span>
            </h1>
            <p className="text-pretty text-sm text-spectrum-text-secondary">{t.history.intro}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="tabular-nums text-spectrum-text-secondary">
              {t.history.storageLabel(formatBytes(totalBytes))}
            </span>
            <div className="flex items-center gap-2">
              <label htmlFor={retentionSelectId} className="text-spectrum-text-secondary">
                {t.history.retentionLabel}
              </label>
              <select
                id={retentionSelectId}
                value={maxRollbacks}
                onChange={(e) => void handleRetentionChange(Number(e.target.value))}
                className="rounded-md border border-spectrum-border bg-spectrum-canvas px-2.5 py-1.5 text-xs text-spectrum-text-primary"
              >
                <option value={0}>{t.history.retentionUnlimited}</option>
                <option value={5}>{t.history.retentionCount(5)}</option>
                <option value={10}>{t.history.retentionCount(10)}</option>
                <option value={20}>{t.history.retentionCount(20)}</option>
              </select>
            </div>
          </div>
        </div>

        {busy && rollbackProgress && rollbackProgress.total > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-spectrum-text-secondary">
              <span>{t.history.progressText(rollbackProgress.current, rollbackProgress.total)}</span>
              <span className="tabular-nums">
                {Math.round((rollbackProgress.current / rollbackProgress.total) * 100)}%
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={rollbackProgress.current}
              aria-valuemin={0}
              aria-valuemax={rollbackProgress.total}
              className="h-2 w-full overflow-hidden rounded-full bg-spectrum-canvas"
            >
              <div
                className="h-full bg-spectrum-accent transition-all"
                style={{
                  width: `${Math.round((rollbackProgress.current / rollbackProgress.total) * 100)}%`
                }}
              />
            </div>
          </div>
        )}

        {actionError !== null && (
          <ErrorMessage title={t.history.errorTitle} error={actionError} />
        )}

        {message && (
          <div
            role="status"
            className="rounded-md border border-spectrum-ok/40 bg-spectrum-ok-bg p-3 text-sm text-spectrum-text-primary"
          >
            {message}
          </div>
        )}

        {records.length === 0 ? (
          <div className="rounded-md border border-spectrum-border bg-spectrum-canvas/60 p-8 text-center">
            <History aria-hidden="true" className="mx-auto mb-3 size-8 text-spectrum-text-muted" />
            <h2 className="text-balance text-sm font-semibold text-spectrum-text-primary">
              {t.history.emptyTitle}
            </h2>
            <p className="mt-1 text-pretty text-sm text-spectrum-text-secondary">
              {t.history.emptyBody}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('restore')}
              className="mt-4 rounded-md bg-spectrum-accent px-4 py-2 text-sm font-medium text-white hover:bg-spectrum-accent-hover"
            >
              {t.history.emptyCta}
            </button>
          </div>
        ) : (
          <ul className="space-y-3">
            {records.map((rec) => {
              const dateText = formatDateTime(rec.createdAt, lang);
              const fileCount = rec.backedUpFiles.length + rec.createdFiles.length;
              return (
                <li
                  key={rec.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-spectrum-border bg-spectrum-canvas p-4 text-xs"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-semibold tabular-nums text-spectrum-text-primary">
                      {t.history.entryTitle(dateText)}
                    </p>
                    <p className="text-pretty text-spectrum-text-secondary">
                      {t.history.entryDetail(
                        prettySourceSummary(rec.sourceSummary),
                        rec.targetVersion,
                        rec.targetProfile
                      )}
                    </p>
                    <p className="tabular-nums text-spectrum-text-muted">
                      {t.common.files(fileCount)} ({formatBytes(rec.totalBytes)})
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={runningProcesses.length > 0}
                      aria-label={t.history.undoAria(dateText)}
                      onClick={() => setPending({ kind: 'undo', record: rec })}
                      className="inline-flex items-center gap-1.5 rounded-md bg-spectrum-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-spectrum-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <RotateCcw aria-hidden="true" className="size-3.5" />
                      {t.history.undo}
                    </button>
                    <button
                      type="button"
                      aria-label={t.history.deleteAria(dateText)}
                      onClick={() => setPending({ kind: 'delete', record: rec })}
                      className="inline-flex items-center gap-1.5 rounded-md border border-spectrum-border px-2.5 py-1.5 text-xs text-spectrum-text-secondary hover:border-spectrum-danger hover:text-spectrum-danger-text"
                    >
                      <Trash2 aria-hidden="true" className="size-3.5" />
                      {t.history.delete}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={pending !== null}
        title={pending?.kind === 'undo' ? t.history.confirmUndoTitle : t.history.confirmDeleteTitle}
        body={
          pending?.kind === 'undo'
            ? t.history.confirmUndoBody(pendingDate)
            : t.history.confirmDeleteBody
        }
        confirmLabel={pending?.kind === 'undo' ? t.history.undo : t.history.delete}
        closeLabel={t.common.close}
        onConfirm={() => void handleConfirm()}
        onClose={() => setPending(null)}
      />
    </main>
  );
};
