import React, { useEffect, useState } from 'react';
import { ArrowRight, Copy, History, PackageCheck } from 'lucide-react';
import type { AdobeAppId, AdobeAppInfo } from '../../core/types';
import { AppView } from '../components/TopBar';
import { useI18n } from '../i18n';

interface HomePageProps {
  onNavigate: (view: AppView) => void;
}

const APP_BADGE: Record<AdobeAppId, { code: string; shortName: string }> = {
  premiere: { code: 'Pr', shortName: 'Premiere Pro' },
  'after-effects': { code: 'Ae', shortName: 'After Effects' },
  photoshop: { code: 'Ps', shortName: 'Photoshop' },
  illustrator: { code: 'Ai', shortName: 'Illustrator' }
};

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  const { t } = useI18n();
  const [apps, setApps] = useState<AdobeAppInfo[]>([]);

  useEffect(() => {
    void window.maeApi.listApps().then(setApps);
  }, []);

  const primaryCards = [
    {
      view: 'backup' as const,
      icon: Copy,
      title: t.home.backupTitle,
      body: t.home.backupBody,
      cta: t.home.backupCta
    },
    {
      view: 'restore' as const,
      icon: PackageCheck,
      title: t.home.restoreTitle,
      body: t.home.restoreBody,
      cta: t.home.restoreCta
    }
  ];

  const steps = [
    { title: t.home.step1Title, body: t.home.step1Body },
    { title: t.home.step2Title, body: t.home.step2Body },
    { title: t.home.step3Title, body: t.home.step3Body }
  ];

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-6 py-7">
      <section className="space-y-1.5">
        <h1 className="text-balance text-2xl font-semibold text-spectrum-text-primary">
          {t.home.title}
        </h1>
        <p className="max-w-2xl text-pretty text-sm text-spectrum-text-secondary">
          {t.home.subtitle}
        </p>
      </section>

      {/* Ações principais */}
      <section className="space-y-3">
        <div className="grid gap-4 md:grid-cols-2">
          {primaryCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.view}
                type="button"
                onClick={() => onNavigate(card.view)}
                className="group flex flex-col justify-between rounded-lg border border-spectrum-border bg-spectrum-surface p-5 text-left transition-colors hover:border-spectrum-accent hover:bg-spectrum-elevated"
              >
                <div className="space-y-2.5">
                  <div className="inline-flex rounded-lg bg-spectrum-accent/15 p-2.5 text-spectrum-accent-text">
                    <Icon aria-hidden="true" className="size-5" />
                  </div>
                  <h2 className="text-base font-semibold text-spectrum-text-primary">
                    {card.title}
                  </h2>
                  <p className="text-pretty text-sm leading-relaxed text-spectrum-text-secondary">
                    {card.body}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-spectrum-accent-text">
                  {card.cta}
                  <ArrowRight
                    aria-hidden="true"
                    className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none motion-reduce:transition-none"
                  />
                </span>
              </button>
            );
          })}
        </div>

        {/* Faixa horizontal secundária: Histórico */}
        <button
          type="button"
          onClick={() => onNavigate('history')}
          className="group flex w-full flex-wrap items-center justify-between gap-3 rounded-lg border border-spectrum-border bg-spectrum-surface px-5 py-3.5 text-left transition-colors hover:border-spectrum-accent hover:bg-spectrum-elevated"
        >
          <div className="flex items-center gap-3">
            <div className="inline-flex rounded-md bg-spectrum-elevated p-2 text-spectrum-text-secondary">
              <History aria-hidden="true" className="size-4" />
            </div>
            <div>
              <span className="text-sm font-semibold text-spectrum-text-primary">
                {t.home.historyTitle}
              </span>
              <span className="mx-2 hidden text-spectrum-text-muted sm:inline">·</span>
              <span className="block text-xs text-spectrum-text-secondary sm:inline">
                {t.home.historyBody}
              </span>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-spectrum-accent-text">
            {t.home.historyCta}
            <ArrowRight
              aria-hidden="true"
              className="size-3.5 transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none motion-reduce:transition-none"
            />
          </span>
        </button>
      </section>

      {/* Apps compatíveis em linha única */}
      {apps.length > 0 && (
        <section aria-labelledby="apps-title" className="space-y-2.5">
          <h2 id="apps-title" className="text-xs font-semibold text-spectrum-text-primary">
            {t.home.appsTitle}
          </h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {apps.map((app) => {
              const badge = APP_BADGE[app.id];
              return (
                <li
                  key={app.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-spectrum-border bg-spectrum-surface px-3 py-2 text-xs text-spectrum-text-primary"
                >
                  <span className="flex items-center gap-2 font-medium">
                    <span
                      aria-hidden="true"
                      className="flex size-6 items-center justify-center rounded border border-spectrum-border bg-spectrum-canvas text-xs font-semibold text-spectrum-text-primary"
                    >
                      {badge.code}
                    </span>
                    {badge.shortName}
                  </span>
                  {!app.available && (
                    <span className="rounded bg-spectrum-elevated px-1.5 py-0.5 text-xs text-spectrum-text-muted">
                      {t.common.soon}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Como funciona */}
      <section aria-labelledby="how-title" className="space-y-2.5">
        <h2 id="how-title" className="text-xs font-semibold text-spectrum-text-primary">
          {t.home.howTitle}
        </h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="flex gap-2.5">
              <span
                aria-hidden="true"
                className="flex size-5 shrink-0 items-center justify-center rounded-full border border-spectrum-border text-xs tabular-nums text-spectrum-text-secondary"
              >
                {index + 1}
              </span>
              <div>
                <p className="text-xs font-medium text-spectrum-text-primary">{step.title}</p>
                <p className="text-pretty text-xs text-spectrum-text-secondary">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
};
