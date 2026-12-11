import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { useI18n } from '../i18n';
import { classifyError, errorMessageOf } from '../utils/friendlyError';

interface ErrorMessageProps {
  title: string;
  error: unknown;
}

export const ErrorMessage: React.FC<ErrorMessageProps> = ({ title, error }) => {
  const { t } = useI18n();
  const details = errorMessageOf(error);

  return (
    <div
      role="alert"
      className="space-y-2 rounded-md border border-spectrum-danger/40 bg-spectrum-danger-bg p-3 text-sm text-spectrum-text-primary"
    >
      <div className="flex items-start gap-2">
        <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-spectrum-danger-text" />
        <div className="space-y-1">
          <p className="font-semibold text-spectrum-danger-text">{title}</p>
          <p className="text-pretty">{t.errors[classifyError(error)]}</p>
        </div>
      </div>
      {details && (
        <details className="text-xs text-spectrum-text-secondary">
          <summary className="cursor-pointer">{t.common.technicalDetails}</summary>
          <p className="mt-1 break-words font-mono">{details}</p>
        </details>
      )}
    </div>
  );
};
