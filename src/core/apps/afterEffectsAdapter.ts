import path from 'node:path';
import { registerAdobeApp } from '../appRegistry';
import { AdobeAppAdapter, CategoryDefinition, OsContext } from '../types';

function p(ctx: OsContext) {
  return ctx.platform === 'win32' ? path.win32 : path.posix;
}

function getAfterEffectsRoot(ctx: OsContext): string {
  if (ctx.platform === 'win32') {
    const appData = ctx.env.APPDATA || path.win32.join(ctx.homeDir, 'AppData', 'Roaming');
    return path.win32.join(appData, 'Adobe', 'After Effects');
  }
  return path.posix.join(ctx.homeDir, 'Library', 'Preferences', 'Adobe', 'After Effects');
}

function getDocumentsDir(ctx: OsContext): string {
  if (ctx.platform === 'win32') {
    const userProfile = ctx.env.USERPROFILE || ctx.homeDir;
    return path.win32.join(userProfile, 'Documents');
  }
  return path.posix.join(ctx.homeDir, 'Documents');
}

function getAfterEffectsCategories(): CategoryDefinition[] {
  return [
    {
      id: 'workspaces',
      compatibility: 'portable',
      selectedByDefault: true,
      resolveTargets: (ctx, _version, profilePath) => [
        { path: p(ctx).join(profilePath, 'ModifiedWorkspaces'), scope: 'user', kind: 'dir' }
      ]
    },
    {
      id: 'shortcuts',
      compatibility: 'needs-transform',
      selectedByDefault: true,
      resolveTargets: (ctx, _version, profilePath) => [
        { path: p(ctx).join(profilePath, 'aeks'), scope: 'user', kind: 'dir' }
      ]
    },
    {
      id: 'effect-presets',
      compatibility: 'portable',
      selectedByDefault: true,
      resolveTargets: (ctx, version) => [
        {
          path: p(ctx).join(getDocumentsDir(ctx), 'Adobe', `After Effects ${version}`, 'User Presets'),
          scope: 'user',
          kind: 'dir'
        }
      ]
    },
    {
      id: 'cep-extensions',
      compatibility: 'warning-native-binary',
      selectedByDefault: true,
      resolveTargets: (ctx, _version, profilePath) => [
        { path: p(ctx).join(profilePath, 'Scripts', 'ScriptUI Panels'), scope: 'user', kind: 'dir' }
      ]
    },
    {
      id: 'labels-prefs',
      compatibility: 'inventory-only',
      selectedByDefault: false,
      resolveTargets: (ctx, version, profilePath) => [
        {
          path: p(ctx).join(profilePath, `Adobe After Effects ${version} Prefs.txt`),
          scope: 'user',
          kind: 'file'
        }
      ]
    }
  ];
}

export const afterEffectsAdapter: AdobeAppAdapter = {
  info: {
    id: 'after-effects',
    name: 'Adobe After Effects',
    minVersion: 24,
    available: true
  },
  getInstallationsRoot: getAfterEffectsRoot,
  getCategories: getAfterEffectsCategories,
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

registerAdobeApp(afterEffectsAdapter);
