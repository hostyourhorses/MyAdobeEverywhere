import React from 'react';
import logoPng from '../assets/logo.png';
import { useI18n, type Lang } from '../i18n';

export type AppView = 'home' | 'backup' | 'restore' | 'history';

interface TopBarProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
}

const LANGS: Array<{ id: Lang; label: string }> = [
  { id: 'pt-BR', label: 'PT-BR' },
  { id: 'en-US', label: 'EN-US' }
];

export const TopBar: React.FC<TopBarProps> = ({ currentView, onNavigate }) => {
  const { t, lang, setLang } = useI18n();

  const items: Array<{ view: AppView; label: string }> = [
    { view: 'home', label: t.nav.home },
    { view: 'backup', label: t.nav.backup },
    { view: 'restore', label: t.nav.restore },
    { view: 'history', label: t.nav.history }
  ];

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-spectrum-border bg-spectrum-surface px-6 py-3">
      <div className="flex items-center gap-3">
        <img src={logoPng} alt="" className="size-8 rounded-lg" />
        <div>
          <p className="text-base font-semibold tracking-tight text-spectrum-text-primary">
            {t.app.name}
          </p>
          <p className="text-xs text-spectrum-text-secondary">{t.app.subtitle}</p>
        </div>
      </div>

      <nav className="flex items-center gap-2" aria-label={t.nav.aria}>
        {items.map((item) => (
          <button
            key={item.view}
            type="button"
            onClick={() => onNavigate(item.view)}
            aria-current={currentView === item.view ? 'page' : undefined}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              currentView === item.view
                ? 'bg-spectrum-accent text-white'
                : 'text-spectrum-text-secondary hover:bg-spectrum-elevated hover:text-spectrum-text-primary'
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div
        role="group"
        aria-label={t.nav.languageAria}
        className="flex items-center rounded-md border border-spectrum-border bg-spectrum-canvas p-0.5 text-xs"
      >
        {LANGS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setLang(item.id)}
            aria-pressed={lang === item.id}
            className={`rounded px-2.5 py-1 font-medium transition-colors ${
              lang === item.id
                ? 'bg-spectrum-elevated text-spectrum-text-primary'
                : 'text-spectrum-text-muted hover:text-spectrum-text-secondary'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </header>
  );
};
