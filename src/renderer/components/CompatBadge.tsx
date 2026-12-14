import React from 'react';
import type { CompatibilityStatus } from '../../core/types';
import { useI18n } from '../i18n';

const STYLES: Record<CompatibilityStatus, string> = {
  portable: 'border-spectrum-ok/40 bg-spectrum-ok-bg text-spectrum-ok-text',
  'needs-transform': 'border-spectrum-warn/40 bg-spectrum-warn-bg text-spectrum-warn',
  'warning-native-binary': 'border-spectrum-warn/40 bg-spectrum-warn-bg text-spectrum-warn',
  'inventory-only': 'border-spectrum-info/40 bg-spectrum-info-bg text-spectrum-info-text'
};

export function useCompatLabel(): (status: CompatibilityStatus) => string {
  const { t } = useI18n();
  return (status) => {
    switch (status) {
      case 'portable':
        return t.badges.compatible;
      case 'needs-transform':
        return t.badges.convert;
      case 'warning-native-binary':
        return t.badges.checkExtensions;
      case 'inventory-only':
        return t.badges.listOnly;
    }
  };
}

export function useCompatDescription(): (status: CompatibilityStatus) => string {
  const { t } = useI18n();
  return (status) => {
    switch (status) {
      case 'portable':
        return t.badges.legendCompatible;
      case 'needs-transform':
        return t.badges.legendConvert;
      case 'warning-native-binary':
        return t.badges.legendCheckExtensions;
      case 'inventory-only':
        return t.badges.legendListOnly;
    }
  };
}

export const CompatBadge: React.FC<{ status: CompatibilityStatus }> = ({ status }) => {
  const label = useCompatLabel();
  const description = useCompatDescription();
  const hint = description(status);

  return (
    <span className="group/badge relative inline-flex">
      <span
        className={`rounded-full border px-2 py-0.5 text-xs font-medium ${STYLES[status]}`}
      >
        {label(status)}
      </span>
      <span
        role="tooltip"
        className="pointer-events-none invisible absolute bottom-full left-0 z-40 mb-1.5 w-60 rounded-md border border-spectrum-border bg-spectrum-elevated px-2.5 py-1.5 text-[11px] font-normal leading-snug text-spectrum-text-primary opacity-0 shadow-lg transition-opacity group-hover/badge:visible group-hover/badge:opacity-100"
      >
        {hint}
      </span>
    </span>
  );
};
