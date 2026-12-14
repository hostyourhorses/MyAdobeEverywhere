import { describe, expect, it } from 'vitest';
import { getPremiereCategories, getPremiereInstallationsRoot } from '../src/core/pathRegistry';
import { premiereAdapter } from '../src/core/apps/premiereAdapter';
import { OsContext } from '../src/core/types';

const winCtx: OsContext = {
  platform: 'win32',
  homeDir: 'C:\\Users\\Lucas',
  env: {
    USERPROFILE: 'C:\\Users\\Lucas',
    APPDATA: 'C:\\Users\\Lucas\\AppData\\Roaming',
    LOCALAPPDATA: 'C:\\Users\\Lucas\\AppData\\Local'
  }
};

const macCtx: OsContext = {
  platform: 'darwin',
  homeDir: '/Users/Lucas',
  env: {}
};

describe('pathRegistry & premiereAdapter', () => {
  it('resolve raiz de instalacoes do Premiere no Windows e macOS', () => {
    expect(getPremiereInstallationsRoot(winCtx)).toBe('C:\\Users\\Lucas\\Documents\\Adobe\\Premiere Pro');
    expect(getPremiereInstallationsRoot(macCtx)).toBe('/Users/Lucas/Documents/Adobe/Premiere Pro');
  });

  it('aceita apenas versoes 24.x ou superiores', () => {
    expect(premiereAdapter.isSupportedVersion('23.0')).toEqual({ supported: false, majorVersion: 23 });
    expect(premiereAdapter.isSupportedVersion('24.0')).toEqual({ supported: true, majorVersion: 24 });
    expect(premiereAdapter.isSupportedVersion('25.2')).toEqual({ supported: true, majorVersion: 25 });
    expect(premiereAdapter.isSupportedVersion('26.0')).toEqual({ supported: true, majorVersion: 26 });
    expect(premiereAdapter.isSupportedVersion('Layouts')).toEqual({ supported: false, majorVersion: 0 });
  });

  it('mapeia atalhos, AME, LUTs e fontes corretamente no Windows', () => {
    const categories = getPremiereCategories();
    const profileWin = 'C:\\Users\\Lucas\\Documents\\Adobe\\Premiere Pro\\25.0\\Profile-Lucas';

    const shortcuts = categories.find((c) => c.id === 'shortcuts')!;
    expect(shortcuts.resolveTargets(winCtx, '25.0', profileWin)).toEqual([
      { path: `${profileWin}\\Win`, scope: 'user', kind: 'dir' }
    ]);

    const exportPresets = categories.find((c) => c.id === 'export-presets')!;
    expect(exportPresets.resolveTargets(winCtx, '25.0', profileWin)).toEqual([
      { path: 'C:\\Users\\Lucas\\AppData\\Roaming\\Adobe\\Common\\AME\\25.0\\Presets', scope: 'user', kind: 'dir' }
    ]);

    const fonts = categories.find((c) => c.id === 'user-fonts')!;
    expect(fonts.selectedByDefault).toBe(false);
    expect(fonts.resolveTargets(winCtx, '25.0', profileWin)).toEqual([
      { path: 'C:\\Users\\Lucas\\AppData\\Local\\Microsoft\\Windows\\Fonts', scope: 'user', kind: 'dir' }
    ]);
  });

  it('mapeia atalhos, CEP e plugins nativos corretamente no macOS', () => {
    const categories = getPremiereCategories();
    const profileMac = '/Users/Lucas/Documents/Adobe/Premiere Pro/26.0/Profile-Lucas';

    const shortcuts = categories.find((c) => c.id === 'shortcuts')!;
    expect(shortcuts.resolveTargets(macCtx, '26.0', profileMac)).toEqual([
      { path: `${profileMac}/Mac`, scope: 'user', kind: 'dir' }
    ]);

    const cep = categories.find((c) => c.id === 'cep-extensions')!;
    expect(cep.resolveTargets(macCtx, '26.0', profileMac)).toEqual([
      { path: '/Users/Lucas/Library/Application Support/Adobe/CEP/extensions', scope: 'user', kind: 'dir' },
      { path: '/Library/Application Support/Adobe/CEP/extensions', scope: 'system', kind: 'dir' }
    ]);

    const nativePlugins = categories.find((c) => c.id === 'native-plugins')!;
    expect(nativePlugins.compatibility).toBe('inventory-only');
    expect(nativePlugins.resolveTargets(macCtx, '26.0', profileMac).length).toBe(3);
  });

  it('usa documentsDir (ex.: OneDrive no Windows via Electron) para descobrir Premiere Pro', () => {
    const winOneDriveCtx: OsContext = {
      platform: 'win32',
      homeDir: 'C:\\Users\\Lucas',
      documentsDir: 'C:\\Users\\Lucas\\OneDrive\\Documents',
      env: { USERPROFILE: 'C:\\Users\\Lucas' }
    };
    expect(getPremiereInstallationsRoot(winOneDriveCtx)).toBe(
      'C:\\Users\\Lucas\\OneDrive\\Documents\\Adobe\\Premiere Pro'
    );
  });
});
