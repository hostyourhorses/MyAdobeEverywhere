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

export const CompatBadge: React.FC<{ status: CompatibilityStatus }> = ({ status }) => {
  const label = useCompatLabel();
  return (
    <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${STYLES[status]}`}>
      {label(status)}
    </span>
  );
};
