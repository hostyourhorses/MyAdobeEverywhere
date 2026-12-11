import React from 'react';
import { ArrowRight, Copy, History, PackageCheck } from 'lucide-react';
import { AppView } from '../components/TopBar';

interface HomePageProps {
  onNavigate: (view: AppView) => void;
  lang: 'pt-BR' | 'en-US';
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate, lang }) => {
  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <section className="mb-8 space-y-2">
        <h2 className="text-2xl font-semibold text-[#F5F5F5]">
          {lang === 'pt-BR'
            ? 'Leve suas customizações Adobe para qualquer máquina'
            : 'Take your Adobe customizations everywhere'}
        </h2>
        <p className="max-w-2xl text-sm text-[#B3B3B3]">
          {lang === 'pt-BR'
            ? '100% local-first. Escaneie instalações, valide as pastas corretas e migre entre Windows e macOS com segurança.'
            : '100% local-first. Scan installations, verify real folders, and migrate safely between Windows and macOS.'}
        </p>
      </section>

      <div className="grid gap-4 md:grid-cols-3">
        <button
          type="button"
          onClick={() => onNavigate('backup')}
          className="group flex flex-col justify-between rounded-lg border border-spectrum-border bg-spectrum-surface p-5 text-left transition-colors hover:border-spectrum-accent hover:bg-spectrum-elevated"
        >
          <div className="space-y-3">
            <div className="inline-flex rounded-lg bg-spectrum-accent/15 p-2.5 text-spectrum-accent">
              <Copy className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-[#F5F5F5]">
              {lang === 'pt-BR' ? 'Fazer Backup (Copiar)' : 'Create Backup (Copy)'}
            </h3>
            <p className="text-xs leading-relaxed text-[#B3B3B3]">
              {lang === 'pt-BR'
                ? 'Descubra versões e perfis, confira tamanhos, caminhos reais e compatibilidade cross-OS.'
                : 'Discover versions and profiles, inspect sizes, real paths, and cross-OS compatibility.'}
            </p>
          </div>
          <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-spectrum-accent">
            {lang === 'pt-BR' ? 'Escanear agora' : 'Scan now'}
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('restore')}
          className="group flex flex-col justify-between rounded-lg border border-spectrum-border bg-spectrum-surface p-5 text-left transition-colors hover:border-spectrum-accent hover:bg-spectrum-elevated"
        >
          <div className="space-y-3">
            <div className="inline-flex rounded-lg bg-spectrum-accent/15 p-2.5 text-spectrum-accent">
              <PackageCheck className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-[#F5F5F5]">
              {lang === 'pt-BR' ? 'Restaurar (Colar)' : 'Restore (Paste)'}
            </h3>
            <p className="text-xs leading-relaxed text-[#B3B3B3]">
              {lang === 'pt-BR'
                ? 'Importe .maebackup ou pasta aberta com Dry-Run, conversão .kys e ProcessGuard.'
                : 'Import .maebackup or open folder with Dry-Run preview, .kys conversion, and ProcessGuard.'}
            </p>
          </div>
          <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-spectrum-accent">
            {lang === 'pt-BR' ? 'Restaurar agora' : 'Restore now'}
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('rollback')}
          className="group flex flex-col justify-between rounded-lg border border-spectrum-border bg-spectrum-surface p-5 text-left transition-colors hover:border-spectrum-accent hover:bg-spectrum-elevated"
        >
          <div className="space-y-3">
            <div className="inline-flex rounded-lg bg-spectrum-accent/15 p-2.5 text-spectrum-accent">
              <History className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-[#F5F5F5]">
              {lang === 'pt-BR' ? 'Histórico / Rollback' : 'History / Rollback'}
            </h3>
            <p className="text-xs leading-relaxed text-[#B3B3B3]">
              {lang === 'pt-BR'
                ? 'Snapshots automáticos antes de cada restauração para desfazer em 1 clique.'
                : 'Automatic snapshots before each restore to undo in 1 click.'}
            </p>
          </div>
          <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-spectrum-accent">
            {lang === 'pt-BR' ? 'Ver snapshots' : 'View snapshots'}
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </button>
      </div>
    </main>
  );
};
