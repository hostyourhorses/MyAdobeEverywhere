import React, { useEffect, useState } from 'react';
import { Coffee, ExternalLink, Info, QrCode, X } from 'lucide-react';
import pkg from '../../../package.json';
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

const PROJECT_LINKS = {
  buyMeACoffee: 'https://buymeacoffee.com/hostyourhorses',
  pix: 'https://nubank.com.br/cobrar/a3xozu/6ac27fb0-00b4-4f4a-9069-a212f708ba92',
  github: 'https://github.com/hostyourhorses/'
} as const;

export const TopBar: React.FC<TopBarProps> = ({ currentView, onNavigate }) => {
  const { t, lang, setLang } = useI18n();
  const [infoOpen, setInfoOpen] = useState(false);

  useEffect(() => {
    if (!infoOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setInfoOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [infoOpen]);

  const openExternal = (url: string) => {
    void window.maeApi.openExternal(url);
  };

  const items: Array<{ view: AppView; label: string }> = [
    { view: 'home', label: t.nav.home },
    { view: 'backup', label: t.nav.backup },
    { view: 'restore', label: t.nav.restore },
    { view: 'history', label: t.nav.history }
  ];

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-spectrum-border bg-spectrum-surface px-4 py-2.5">
      <div className="flex min-w-0 items-center gap-2.5">
        <img src={logoPng} alt="" className="size-8 shrink-0 rounded-lg" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold tracking-tight text-spectrum-text-primary">
            {t.app.name}
          </p>
          <p className="hidden truncate text-xs text-spectrum-text-secondary lg:block">
            {t.app.subtitle}
          </p>
        </div>
      </div>

      <nav className="flex shrink-0 items-center gap-1.5" aria-label={t.nav.aria}>
        {items.map((item) => (
          <button
            key={item.view}
            type="button"
            onClick={() => onNavigate(item.view)}
            aria-current={currentView === item.view ? 'page' : undefined}
            className={`rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors ${
              currentView === item.view
                ? 'bg-spectrum-accent text-white'
                : 'text-spectrum-text-secondary hover:bg-spectrum-elevated hover:text-spectrum-text-primary'
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="flex shrink-0 items-center gap-2">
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
              className={`rounded px-2 py-1 font-medium transition-colors ${
                lang === item.id
                  ? 'bg-spectrum-elevated text-spectrum-text-primary'
                  : 'text-spectrum-text-muted hover:text-spectrum-text-secondary'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setInfoOpen(true)}
          aria-label={t.nav.infoAria}
          title={t.nav.infoAria}
          className="flex size-8 shrink-0 items-center justify-center rounded-md border border-spectrum-border bg-spectrum-canvas text-spectrum-text-secondary transition-colors hover:bg-spectrum-elevated hover:text-spectrum-text-primary"
        >
          <Info className="size-4" />
        </button>
      </div>

      {infoOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setInfoOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="info-modal-title"
            className="w-full max-w-md rounded-xl border border-spectrum-border bg-spectrum-surface p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <img src={logoPng} alt="" className="size-10 rounded-lg" />
                <div>
                  <div className="flex items-center gap-2">
                    <h2
                      id="info-modal-title"
                      className="text-base font-semibold text-spectrum-text-primary"
                    >
                      {t.info.title}
                    </h2>
                    <span className="rounded-full border border-spectrum-border bg-spectrum-canvas px-2 py-0.5 text-[11px] font-medium tabular-nums text-spectrum-text-secondary">
                      v{pkg.version}
                    </span>
                  </div>
                  <p className="text-xs text-spectrum-text-secondary">{t.info.developedBy}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInfoOpen(false)}
                aria-label={t.common.close}
                className="rounded-md p-1 text-spectrum-text-secondary transition-colors hover:bg-spectrum-elevated hover:text-spectrum-text-primary"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <p className="mb-2 text-xs font-medium text-spectrum-text-secondary">
                  {t.info.supportLabel}
                </p>
                <div className={lang === 'pt-BR' ? 'grid grid-cols-2 gap-2' : 'grid grid-cols-1 gap-2'}>
                  <button
                    type="button"
                    onClick={() => openExternal(PROJECT_LINKS.buyMeACoffee)}
                    className="flex items-center justify-between rounded-lg border border-spectrum-border bg-spectrum-canvas px-3 py-2 text-sm font-medium text-spectrum-text-primary transition-colors hover:bg-spectrum-elevated"
                  >
                    <span className="flex items-center gap-2">
                      <Coffee className="size-4 text-spectrum-accent" />
                      {t.info.buyMeACoffee}
                    </span>
                    <ExternalLink className="size-3.5 text-spectrum-text-muted" />
                  </button>

                  {lang === 'pt-BR' && (
                    <button
                      type="button"
                      onClick={() => openExternal(PROJECT_LINKS.pix)}
                      className="flex items-center justify-between rounded-lg border border-spectrum-border bg-spectrum-canvas px-3 py-2 text-sm font-medium text-spectrum-text-primary transition-colors hover:bg-spectrum-elevated"
                    >
                      <span className="flex items-center gap-2">
                        <QrCode className="size-4 text-spectrum-accent" />
                        {t.info.pix}
                      </span>
                      <ExternalLink className="size-3.5 text-spectrum-text-muted" />
                    </button>
                  )}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-medium text-spectrum-text-secondary">
                  {t.info.githubLabel}
                </p>
                <button
                  type="button"
                  onClick={() => openExternal(PROJECT_LINKS.github)}
                  className="flex w-full items-center justify-between rounded-lg border border-spectrum-border bg-spectrum-canvas px-3 py-2 text-sm font-medium text-spectrum-text-primary transition-colors hover:bg-spectrum-elevated"
                >
                  <span>{t.info.github}</span>
                  <ExternalLink className="size-3.5 text-spectrum-text-muted" />
                </button>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setInfoOpen(false)}
                className="rounded-md bg-spectrum-elevated px-4 py-1.5 text-sm font-medium text-spectrum-text-primary transition-colors hover:bg-spectrum-border"
              >
                {t.common.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
