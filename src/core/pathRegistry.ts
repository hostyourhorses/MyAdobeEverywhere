import fs from 'node:fs';
import path from 'node:path';
import { CategoryDefinition, OsContext } from './types';

function p(ctx: OsContext) {
  return ctx.platform === 'win32' ? path.win32 : path.posix;
}

function getWinEnv(ctx: OsContext, key: string, fallbackParts: string[]): string {
  const val = ctx.env[key];
  if (val && val.trim().length > 0) return val;
  return path.win32.join(ctx.homeDir, ...fallbackParts);
}

function getUserAppData(ctx: OsContext): string {
  if (ctx.platform === 'win32') {
    return getWinEnv(ctx, 'APPDATA', ['AppData', 'Roaming']);
  }
  return path.posix.join(ctx.homeDir, 'Library', 'Application Support');
}

export function resolveDocumentsDir(ctx: OsContext): string {
  if (ctx.documentsDir && ctx.documentsDir.trim().length > 0) {
    return ctx.documentsDir;
  }
  if (ctx.platform === 'win32') {
    const userProfile = getWinEnv(ctx, 'USERPROFILE', []);
    const standardDocs = path.win32.join(userProfile, 'Documents');

    // Se a pasta padrão já contém Adobe, usa imediatamente
    if (fs.existsSync(path.win32.join(standardDocs, 'Adobe'))) {
      return standardDocs;
    }

    // No Windows 10/11 com OneDrive ativo, Documentos frequentemente fica em OneDrive\Documents
    const oneDriveRoots = [
      ctx.env.OneDrive,
      ctx.env.OneDriveConsumer,
      ctx.env.OneDriveCommercial,
      path.win32.join(userProfile, 'OneDrive')
    ].filter((v): v is string => Boolean(v && v.trim().length > 0));

    for (const root of oneDriveRoots) {
      for (const docsName of ['Documents', 'Documentos']) {
        const candidate = path.win32.join(root, docsName);
        if (fs.existsSync(path.win32.join(candidate, 'Adobe'))) {
          return candidate;
        }
      }
    }

    return standardDocs;
  }
  return path.posix.join(ctx.homeDir, 'Documents');
}

export function getPremiereInstallationsRoot(ctx: OsContext): string {
  return p(ctx).join(resolveDocumentsDir(ctx), 'Adobe', 'Premiere Pro');
}

export function getPremiereCategories(): CategoryDefinition[] {
  return [
    {
      id: 'workspaces',
      compatibility: 'portable',
      selectedByDefault: true,
      resolveTargets: (ctx, _version, profilePath) => [
        { path: p(ctx).join(profilePath, 'Layouts'), scope: 'user', kind: 'dir' }
      ]
    },
    {
      id: 'shortcuts',
      compatibility: 'needs-transform',
      selectedByDefault: true,
      resolveTargets: (ctx, _version, profilePath) => [
        {
          path: p(ctx).join(profilePath, ctx.platform === 'win32' ? 'Win' : 'Mac'),
          scope: 'user',
          kind: 'dir'
        }
      ]
    },
    {
      id: 'effect-presets',
      compatibility: 'portable',
      selectedByDefault: true,
      resolveTargets: (ctx, _version, profilePath) => [
        {
          path: p(ctx).join(profilePath, 'Effect Presets and Custom Items.prfpset'),
          scope: 'user',
          kind: 'file'
        },
        {
          path: p(ctx).join(profilePath, 'Settings', 'Custom'),
          scope: 'user',
          kind: 'dir'
        }
      ]
    },
    {
      id: 'sequence-presets',
      compatibility: 'portable',
      selectedByDefault: true,
      resolveTargets: (ctx, _version, profilePath) => [
        {
          path: p(ctx).join(profilePath, 'Settings', 'SequencePresets', 'Custom'),
          scope: 'user',
          kind: 'dir'
        }
      ]
    },
    {
      id: 'export-presets',
      compatibility: 'portable',
      selectedByDefault: true,
      resolveTargets: (ctx, version) => [
        {
          path: p(ctx).join(getUserAppData(ctx), 'Adobe', 'Common', 'AME', version, 'Presets'),
          scope: 'user',
          kind: 'dir'
        }
      ]
    },
    {
      id: 'mogrts',
      compatibility: 'portable',
      selectedByDefault: true,
      resolveTargets: (ctx) => {
        const shared =
          ctx.platform === 'win32'
            ? path.win32.join('C:', 'Users', 'Public', 'Documents', 'Adobe', 'Motion Graphics Templates')
            : path.posix.join('/Users', 'Shared', 'Adobe', 'Motion Graphics Templates');
        return [
          {
            path: p(ctx).join(getUserAppData(ctx), 'Adobe', 'Common', 'Motion Graphics Templates'),
            scope: 'user',
            kind: 'dir'
          },
          { path: shared, scope: 'user', kind: 'dir' }
        ];
      }
    },
    {
      id: 'luts',
      compatibility: 'portable',
      selectedByDefault: true,
      resolveTargets: (ctx) => {
        const systemPath =
          ctx.platform === 'win32'
            ? path.win32.join('C:', 'Program Files', 'Adobe', 'Common', 'LUTs')
            : path.posix.join('/Library', 'Application Support', 'Adobe', 'Common', 'LUTs');
        return [
          {
            path: p(ctx).join(getUserAppData(ctx), 'Adobe', 'Common', 'LUTs'),
            scope: 'user',
            kind: 'dir'
          },
          { path: systemPath, scope: 'system', kind: 'dir' }
        ];
      }
    },
    {
      id: 'labels-prefs',
      compatibility: 'needs-transform',
      selectedByDefault: true,
      resolveTargets: (ctx, _version, profilePath) => [
        {
          path: p(ctx).join(resolveDocumentsDir(ctx), 'Adobe', 'Common', 'Assets', 'Label Color Presets'),
          scope: 'user',
          kind: 'dir'
        },
        {
          path: p(ctx).join(profilePath, 'Adobe Premiere Pro Prefs'),
          scope: 'user',
          kind: 'file'
        }
      ]
    },
    {
      id: 'cep-extensions',
      compatibility: 'warning-native-binary',
      selectedByDefault: true,
      resolveTargets: (ctx) => {
        const userCep = {
          path: p(ctx).join(getUserAppData(ctx), 'Adobe', 'CEP', 'extensions'),
          scope: 'user' as const,
          kind: 'dir' as const
        };
        if (ctx.platform === 'win32') {
          return [
            userCep,
            {
              path: path.win32.join('C:', 'Program Files (x86)', 'Common Files', 'Adobe', 'CEP', 'extensions'),
              scope: 'system',
              kind: 'dir'
            },
            {
              path: path.win32.join('C:', 'Program Files', 'Common Files', 'Adobe', 'CEP', 'extensions'),
              scope: 'system',
              kind: 'dir'
            }
          ];
        }
        return [
          userCep,
          {
            path: path.posix.join('/Library', 'Application Support', 'Adobe', 'CEP', 'extensions'),
            scope: 'system',
            kind: 'dir'
          }
        ];
      }
    },
    {
      id: 'uxp-plugins',
      compatibility: 'inventory-only',
      selectedByDefault: true,
      resolveTargets: (ctx) => {
        const systemPath =
          ctx.platform === 'win32'
            ? path.win32.join('C:', 'Program Files', 'Common Files', 'Adobe', 'UXP', 'Plugins', 'External')
            : path.posix.join('/Library', 'Application Support', 'Adobe', 'UXP', 'Plugins', 'External');
        return [
          {
            path: p(ctx).join(getUserAppData(ctx), 'Adobe', 'UXP', 'Plugins', 'External'),
            scope: 'user',
            kind: 'dir'
          },
          { path: systemPath, scope: 'system', kind: 'dir' }
        ];
      }
    },
    {
      id: 'native-plugins',
      compatibility: 'inventory-only',
      selectedByDefault: true,
      resolveTargets: (ctx) => {
        if (ctx.platform === 'win32') {
          return [
            {
              path: path.win32.join('C:', 'Program Files', 'Adobe', 'Common', 'Plug-ins', '7.0', 'MediaCore'),
              scope: 'system',
              kind: 'dir'
            },
            {
              path: path.win32.join('C:', 'Program Files', 'Common Files', 'VST3'),
              scope: 'system',
              kind: 'dir'
            }
          ];
        }
        return [
          {
            path: path.posix.join('/Library', 'Application Support', 'Adobe', 'Common', 'Plug-ins', '7.0', 'MediaCore'),
            scope: 'system',
            kind: 'dir'
          },
          {
            path: path.posix.join('/Library', 'Audio', 'Plug-Ins', 'VST3'),
            scope: 'system',
            kind: 'dir'
          },
          {
            path: path.posix.join('/Library', 'Audio', 'Plug-Ins', 'Components'),
            scope: 'system',
            kind: 'dir'
          }
        ];
      }
    },
    {
      id: 'user-fonts',
      compatibility: 'portable',
      selectedByDefault: false,
      resolveTargets: (ctx) => {
        if (ctx.platform === 'win32') {
          const localAppData = getWinEnv(ctx, 'LOCALAPPDATA', ['AppData', 'Local']);
          return [
            {
              path: path.win32.join(localAppData, 'Microsoft', 'Windows', 'Fonts'),
              scope: 'user',
              kind: 'dir'
            }
          ];
        }
        return [
          {
            path: path.posix.join(ctx.homeDir, 'Library', 'Fonts'),
            scope: 'user',
            kind: 'dir'
          }
        ];
      }
    }
  ];
}
