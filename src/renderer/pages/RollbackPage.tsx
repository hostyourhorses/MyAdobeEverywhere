import React, { useEffect, useState } from 'react';
import { History, RotateCcw, Trash2 } from 'lucide-react';
import { RollbackRecord } from '../../core/types';
import { formatBytes } from '../components/CategoryCheckCard';

interface RollbackPageProps {
  lang: 'pt-BR' | 'en-US';
}

export const RollbackPage: React.FC<RollbackPageProps> = ({ lang }) => {
  const [records, setRecords] = useState<RollbackRecord[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  const load = async () => {
    const list = await window.maeApi.listRollbacks();
    setRecords(list);
  };

  useEffect(() => {
    void load();
  }, []);

  const handleRollback = async (id: string) => {
    await window.maeApi.rollbackRestore(id);
    setMessage(
      lang === 'pt-BR'
        ? `Rollback ${id} aplicado com sucesso!`
        : `Rollback ${id} applied successfully!`
    );
    await load();
  };

  const handleDelete = async (id: string) => {
    await window.maeApi.deleteRollback(id);
    await load();
  };

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-6 py-6">
      <section className="rounded-lg border border-spectrum-border bg-spectrum-surface p-5">
        <div className="mb-4 flex items-center gap-2">
          <History className="h-5 w-5 text-spectrum-accent" />
          <h2 className="text-base font-semibold text-[#F5F5F5]">
            {lang === 'pt-BR' ? 'Histórico de Snapshots & Rollback' : 'Snapshot History & Rollback'}
          </h2>
        </div>

        {message && (
          <div className="mb-4 rounded-md border border-spectrum-ok/40 bg-spectrum-ok-bg p-3 text-xs text-[#F5F5F5]">
            {message}
          </div>
        )}

        {records.length === 0 ? (
          <p className="text-xs text-[#808080]">
            {lang === 'pt-BR'
              ? 'Nenhum snapshot de rollback registrado ainda. Eles são criados automaticamente antes de cada restauração.'
              : 'No rollback snapshots recorded yet. They are created automatically before each restore.'}
          </p>
        ) : (
          <div className="space-y-3">
            {records.map((rec) => (
              <div
                key={rec.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-spectrum-border bg-spectrum-canvas p-4 text-xs"
              >
                <div className="space-y-1">
                  <p className="font-semibold text-[#F5F5F5]">{rec.sourceSummary}</p>
                  <p className="text-[#B3B3B3]">
                    {lang === 'pt-BR' ? 'Destino:' : 'Target:'} {rec.targetVersion} • {rec.targetProfile} •{' '}
                    {rec.backedUpFiles.length + rec.createdFiles.length}{' '}
                    {lang === 'pt-BR' ? 'arquivos' : 'files'} ({formatBytes(rec.totalBytes)})
                  </p>
                  <p className="font-mono text-[11px] text-[#808080]">{rec.createdAt}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleRollback(rec.id)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-spectrum-accent px-3 py-1.5 font-medium text-white hover:bg-spectrum-accent-hover"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {lang === 'pt-BR' ? 'Desfazer restauração' : 'Undo restore'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(rec.id)}
                    className="inline-flex items-center gap-1 rounded-md border border-spectrum-border px-2.5 py-1.5 text-[#B3B3B3] hover:border-spectrum-danger hover:text-spectrum-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
};
