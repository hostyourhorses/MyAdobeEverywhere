import path from 'node:path';
import { registerAdobeApp } from '../appRegistry';
import { AdobeAppAdapter, CategoryDefinition, OsContext } from '../types';

function p(ctx: OsContext) {
  return ctx.platform === 'win32' ? path.win32 : path.posix;
}

function getIllustratorRoot(ctx: OsContext): string {
  if (ctx.platform === 'win32') {
    const appData = ctx.env.APPDATA || path.win32.join(ctx.homeDir, 'AppData', 'Roaming');
    return path.win32.join(appData, 'Adobe');
  }
  return path.posix.join(ctx.homeDir, 'Library', 'Preferences');
}

function getIllustratorCategories(): CategoryDefinition[] {
  return [
    {
      id: 'workspaces',
      compatibility: 'portable',
      selectedByDefault: true,
      resolveTargets: (ctx, _version, profilePath) => [
        { path: p(ctx).join(profilePath, 'Workspaces'), scope: 'user', kind: 'dir' }
      ]
    },
    {
      id: 'shortcuts',
      compatibility: 'needs-transform',
      selectedByDefault: true,
      resolveTargets: (ctx, _version, profilePath) => [
        { path: p(ctx).join(profilePath, 'Keyboard Shortcuts'), scope: 'user', kind: 'dir' }
      ]
    },
    {
      id: 'effect-presets',
      compatibility: 'portable',
      selectedByDefault: true,
      resolveTargets: (ctx, _version, profilePath) => [
        { path: p(ctx).join(profilePath, 'Actions'), scope: 'user', kind: 'dir' }
      ]
    },
    {
      id: 'labels-prefs',
      compatibility: 'inventory-only',
      selectedByDefault: false,
      resolveTargets: (ctx, _version, profilePath) => [
        { path: p(ctx).join(profilePath, 'Adobe Illustrator Prefs'), scope: 'user', kind: 'file' }
      ]
    }
  ];
}

export const illustratorAdapter: AdobeAppAdapter = {
  info: {
    id: 'illustrator',
    name: 'Adobe Illustrator',
    minVersion: 28,
    available: true
  },
  getInstallationsRoot: getIllustratorRoot,
  getCategories: getIllustratorCategories,
  isSupportedVersion: (versionDirName: string) => {
    const match = /^Adobe Illustrator (2[89]|[3-9]\d)(?: Settings)?$/i.exec(versionDirName.trim());
    if (!match) return { supported: false, majorVersion: 0 };
    return { supported: true, majorVersion: Number(match[1]) };
  }
};

registerAdobeApp(illustratorAdapter);
