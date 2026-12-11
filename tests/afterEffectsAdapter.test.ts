import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { afterEffectsAdapter } from '../src/core/apps/afterEffectsAdapter';
import { scanAdobeApp } from '../src/core/scanner';
import { OsContext } from '../src/core/types';

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mae-ae-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe('afterEffectsAdapter', () => {
  it('resolve raiz de instalacoes do After Effects no Windows e macOS', () => {
    const winCtx: OsContext = {
      platform: 'win32',
      homeDir: 'C:\\Users\\Lucas',
      env: { APPDATA: 'C:\\Users\\Lucas\\AppData\\Roaming' }
    };
    const macCtx: OsContext = { platform: 'darwin', homeDir: '/Users/Lucas', env: {} };

    expect(afterEffectsAdapter.getInstallationsRoot(winCtx)).toBe(
      'C:\\Users\\Lucas\\AppData\\Roaming\\Adobe\\After Effects'
    );
    expect(afterEffectsAdapter.getInstallationsRoot(macCtx)).toBe(
      '/Users/Lucas/Library/Preferences/Adobe/After Effects'
    );
  });

  it('descobre versao 25.0 do After Effects com perfil Default e workspaces', () => {
    const home = makeTempDir();
    const ae25 = path.join(home, 'Library', 'Preferences', 'Adobe', 'After Effects', '25.0');
    fs.mkdirSync(path.join(ae25, 'ModifiedWorkspaces'), { recursive: true });
    fs.writeFileSync(path.join(ae25, 'ModifiedWorkspaces', 'Motion.xml'), '<ws />');

    const ctx: OsContext = { platform: 'darwin', homeDir: home, env: {} };
    const summary = scanAdobeApp('after-effects', ctx);

    expect(summary.installations).toHaveLength(1);
    expect(summary.activeVersion).toBe('25.0');
    expect(summary.activeProfile?.name).toBe('Default');
    const ws = summary.categories.find((c) => c.categoryId === 'workspaces')!;
    expect(ws.fileCount).toBe(1);
  });
});
