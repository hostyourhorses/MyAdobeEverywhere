import path from 'node:path';
import { registerAdobeApp } from '../appRegistry';
import { AdobeAppAdapter, CategoryDefinition, OsContext } from '../types';

function p(ctx: OsContext) {
  return ctx.platform === 'win32' ? path.win32 : path.posix;
}

function getPhotoshopRoot(ctx: OsContext): string {
  if (ctx.platform === 'win32') {
    const appData = ctx.env.APPDATA || path.win32.join(ctx.homeDir, 'AppData', 'Roaming');
    return path.win32.join(appData, 'Adobe');
  }
  return path.posix.join(ctx.homeDir, 'Library', 'Preferences');
}

function getPhotoshopCategories(): CategoryDefinition[] {
  return [
    {
      id: 'workspaces',
      compatibility: 'portable',
      selectedByDefault: true,
      resolveTargets: (ctx, _version, profilePath) => [
        { path: p(ctx).join(profilePath, 'WorkSpaces (Modified)'), scope: 'user', kind: 'dir' }
      ]
    },
    {
      id: 'shortcuts',
      compatibility: 'needs-transform',
      selectedByDefault: true,
      resolveTargets: (ctx, _version, profilePath) => [
        { path: p(ctx).join(profilePath, 'Keyboard Shortcuts.psp'), scope: 'user', kind: 'file' }
      ]
    },
    {
      id: 'effect-presets',
      compatibility: 'portable',
      selectedByDefault: true,
      resolveTargets: (ctx, _version, profilePath) => [
        { path: p(ctx).join(profilePath, 'Presets'), scope: 'user', kind: 'dir' }
      ]
    },
    {
      id: 'labels-prefs',
      compatibility: 'inventory-only',
      selectedByDefault: false,
      resolveTargets: (ctx, _version, profilePath) => [
        { path: p(ctx).join(profilePath, 'Adobe Photoshop Prefs.psp'), scope: 'user', kind: 'file' }
      ]
    }
  ];
}

export const photoshopAdapter: AdobeAppAdapter = {
  info: {
    id: 'photoshop',
    name: 'Adobe Photoshop',
    minVersion: 2024,
    available: true
  },
  getInstallationsRoot: getPhotoshopRoot,
  getCategories: getPhotoshopCategories,
  isSupportedVersion: (versionDirName: string) => {
    const match = /^Adobe Photoshop (202[4-9]|20[3-9]\d)(?: Settings)?$/i.exec(versionDirName.trim());
    if (!match) return { supported: false, majorVersion: 0 };
    return { supported: true, majorVersion: Number(match[1]) };
  }
};

registerAdobeApp(photoshopAdapter);
