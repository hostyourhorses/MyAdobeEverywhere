import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { listAdobeApps } from '../src/core/appRegistry';
import '../src/core/apps/photoshopAdapter';
import '../src/core/apps/illustratorAdapter';
import { scanAdobeApp } from '../src/core/scanner';
import { OsContext } from '../src/core/types';

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mae-psai-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe('photoshopAdapter & illustratorAdapter', () => {
  it('lista todos os 4 aplicativos Adobe como disponiveis', () => {
    const apps = listAdobeApps();
    expect(apps.every((a) => a.available)).toBe(true);
    expect(apps.map((a) => a.id)).toEqual(
      expect.arrayContaining(['premiere', 'after-effects', 'photoshop', 'illustrator'])
    );
  });

  it('descobre Photoshop 2025 e Illustrator 29 no macOS', () => {
    const home = makeTempDir();
    const psDir = path.join(home, 'Library', 'Preferences', 'Adobe Photoshop 2025 Settings');
    const aiDir = path.join(home, 'Library', 'Preferences', 'Adobe Illustrator 29 Settings');
    fs.mkdirSync(path.join(psDir, 'WorkSpaces (Modified)'), { recursive: true });
    fs.mkdirSync(path.join(aiDir, 'Workspaces'), { recursive: true });
    fs.writeFileSync(path.join(psDir, 'WorkSpaces (Modified)', 'Retouch.psw'), 'ws');
    fs.writeFileSync(path.join(aiDir, 'Workspaces', 'Vector.aiw'), 'ws');

    const ctx: OsContext = { platform: 'darwin', homeDir: home, env: {} };

    const psSummary = scanAdobeApp('photoshop', ctx);
    expect(psSummary.activeVersion).toBe('Adobe Photoshop 2025 Settings');
    expect(psSummary.categories.find((c) => c.categoryId === 'workspaces')?.fileCount).toBe(1);

    const aiSummary = scanAdobeApp('illustrator', ctx);
    expect(aiSummary.activeVersion).toBe('Adobe Illustrator 29 Settings');
    expect(aiSummary.categories.find((c) => c.categoryId === 'workspaces')?.fileCount).toBe(1);
  });
});
