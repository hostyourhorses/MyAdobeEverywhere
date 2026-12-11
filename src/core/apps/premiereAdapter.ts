import { registerAdobeApp } from '../appRegistry';
import { getPremiereCategories, getPremiereInstallationsRoot } from '../pathRegistry';
import { AdobeAppAdapter } from '../types';

export const premiereAdapter: AdobeAppAdapter = {
  info: {
    id: 'premiere',
    name: 'Adobe Premiere Pro',
    minVersion: 24,
    available: true
  },
  getInstallationsRoot: getPremiereInstallationsRoot,
  getCategories: getPremiereCategories,
  isSupportedVersion: (versionDirName: string) => {
    const match = /^(\d+)(?:\.\d+)?$/.exec(versionDirName.trim());
    if (!match) return { supported: false, majorVersion: 0 };
    const majorVersion = Number(match[1]);
    return {
      supported: Number.isFinite(majorVersion) && majorVersion >= 24,
      majorVersion
    };
  }
};

registerAdobeApp(premiereAdapter);
