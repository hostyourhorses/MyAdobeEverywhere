import React from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';
import type { RunningAdobeProcess } from '../../core/systemTools';
import { useI18n } from '../i18n';

interface OpenAppsBannerProps {
  processes: RunningAdobeProcess[];
  onRecheck: () => void;
}

export const OpenAppsBanner: React.FC<OpenAppsBannerProps> = ({ processes, onRecheck }) => {
  const { t } = useI18n();
  if (processes.length === 0) return null;

  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-spectrum-warn/50 bg-spectrum-warn-bg p-4 text-sm"
    >
      <div className="flex items-start gap-2.5 text-spectrum-warn">
        <ShieldAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        <div>
          <p className="text-balance font-semibold">{t.openApps.title}</p>
          <p className="text-pretty text-spectrum-text-primary">
            {t.openApps.body(processes.map((p) => p.name).join(', '))}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onRecheck}
        className="inline-flex items-center gap-1.5 rounded-md border border-spectrum-warn/50 px-3 py-1.5 text-sm font-medium text-spectrum-text-primary hover:bg-spectrum-warn/20"
      >
        <RefreshCw aria-hidden="true" className="size-4" />
        {t.openApps.recheck}
      </button>
    </div>
  );
};
