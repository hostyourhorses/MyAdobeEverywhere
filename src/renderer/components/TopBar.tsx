import React from 'react';
import logoSvg from '../assets/logo.svg';

export type AppView = 'home' | 'backup' | 'restore' | 'rollback';

interface TopBarProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  lang: 'pt-BR' | 'en-US';
  onToggleLang: (lang: 'pt-BR' | 'en-US') => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  currentView,
  onNavigate,
  lang,
  onToggleLang
}) => {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-spectrum-border bg-spectrum-surface px-6 py-3">
      <div className="flex items-center gap-3">
        <img src={logoSvg} alt="MAe Logo" className="h-8 w-8 rounded-lg" />
        <div>
          <h1 className="text-base font-semibold tracking-tight text-[#F5F5F5]">
            MyAdobeEverywhere <span className="text-xs font-normal text-[#808080]">MAe</span>
          </h1>
          <p className="text-xs text-[#B3B3B3]">
            {lang === 'pt-BR'
              ? 'Backup e migração cross-OS de ambientes Adobe'
              : 'Cross-OS backup & migration for Adobe environments'}
          </p>
        </div>
      </div>

      <nav className="flex items-center gap-2" aria-label="Navegação principal">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            currentView === 'home'
              ? 'bg-spectrum-accent text-white'
              : 'text-[#B3B3B3] hover:bg-spectrum-elevated hover:text-[#F5F5F5]'
          }`}
        >
          {lang === 'pt-BR' ? 'Início' : 'Home'}
        </button>
        <button
          type="button"
          onClick={() => onNavigate('backup')}
          className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            currentView === 'backup'
              ? 'bg-spectrum-accent text-white'
              : 'text-[#B3B3B3] hover:bg-spectrum-elevated hover:text-[#F5F5F5]'
          }`}
        >
          {lang === 'pt-BR' ? 'Copiar (Backup)' : 'Copy (Backup)'}
        </button>
        <button
          type="button"
          onClick={() => onNavigate('restore')}
          className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            currentView === 'restore'
              ? 'bg-spectrum-accent text-white'
              : 'text-[#B3B3B3] hover:bg-spectrum-elevated hover:text-[#F5F5F5]'
          }`}
        >
          {lang === 'pt-BR' ? 'Colar (Restaurar)' : 'Paste (Restore)'}
        </button>
        <button
          type="button"
          onClick={() => onNavigate('rollback')}
          className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            currentView === 'rollback'
              ? 'bg-spectrum-accent text-white'
              : 'text-[#B3B3B3] hover:bg-spectrum-elevated hover:text-[#F5F5F5]'
          }`}
        >
          {lang === 'pt-BR' ? 'Rollback' : 'Rollback'}
        </button>
      </nav>

      <div className="flex items-center rounded-md border border-spectrum-border bg-spectrum-canvas p-0.5 text-xs">
        <button
          type="button"
          onClick={() => onToggleLang('pt-BR')}
          className={`rounded px-2.5 py-1 font-medium transition-colors ${
            lang === 'pt-BR' ? 'bg-spectrum-elevated text-[#F5F5F5]' : 'text-[#808080] hover:text-[#B3B3B3]'
          }`}
        >
          PT-BR
        </button>
        <button
          type="button"
          onClick={() => onToggleLang('en-US')}
          className={`rounded px-2.5 py-1 font-medium transition-colors ${
            lang === 'en-US' ? 'bg-spectrum-elevated text-[#F5F5F5]' : 'text-[#808080] hover:text-[#B3B3B3]'
          }`}
        >
          EN-US
        </button>
      </div>
    </header>
  );
};
