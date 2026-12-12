import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { runBackup, runBatchBackup } from '../src/core/backupEngine';
import { scanAdobeApp } from '../src/core/scanner';
import { BackupManifest, OsContext } from '../src/core/types';

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mae-backup-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

function createFakePremiereEnv(home: string): OsContext {
  const profile = path.join(home, 'Documents', 'Adobe', 'Premiere Pro', '25.0', 'Profile-Lucas');
  fs.mkdirSync(path.join(profile, 'Layouts'), { recursive: true });
  fs.mkdirSync(path.join(profile, 'Mac'), { recursive: true });
  fs.writeFileSync(path.join(profile, 'Layouts', 'Color.xml'), '<workspace>Color</workspace>');
  fs.writeFileSync(path.join(profile, 'Mac', 'Edit.kys'), '<shortcuts>Edit</shortcuts>');
  fs.writeFileSync(path.join(profile, 'Layouts', '.DS_Store'), 'junk');
  return { platform: 'darwin', homeDir: home, env: {} };
}

describe('backupEngine', () => {
  it('exporta backup em pasta aberta com manifest.json, SHA-256 e REPORT.md', async () => {
    const home = makeTempDir();
    const dest = makeTempDir();
    const ctx = createFakePremiereEnv(home);
    const summary = scanAdobeApp('premiere', ctx);

    const result = await runBackup({
      summary,
      selectedCategories: ['workspaces', 'shortcuts'],
      format: 'folder',
      destinationDir: dest
    });

    expect(result.format).toBe('folder');
    expect(result.totalFiles).toBe(2);
    expect(fs.existsSync(result.manifestPath)).toBe(true);
    expect(fs.existsSync(result.reportPath)).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(result.manifestPath, 'utf-8')) as BackupManifest;
    expect(manifest.appId).toBe('premiere');
    expect(manifest.files).toHaveLength(2);
    expect(manifest.files.every((f) => !f.relativePath.includes('\\'))).toBe(true);

    for (const entry of manifest.files) {
      const copied = path.join(result.outputPath, ...entry.relativePath.split('/'));
      expect(fs.existsSync(copied)).toBe(true);
      const actualHash = crypto.createHash('sha256').update(fs.readFileSync(copied)).digest('hex');
      expect(actualHash).toBe(entry.sha256);
    }
  });

  it('exporta backup em arquivo unico .maebackup (ZIP streaming)', async () => {
    const home = makeTempDir();
    const dest = makeTempDir();
    const ctx = createFakePremiereEnv(home);
    const summary = scanAdobeApp('premiere', ctx);

    const phases: string[] = [];
    const result = await runBackup(
      {
        summary,
        selectedCategories: ['workspaces', 'shortcuts'],
        format: 'archive',
        destinationDir: dest
      },
      (p) => phases.push(p.phase)
    );

    expect(result.format).toBe('archive');
    expect(result.outputPath.endsWith('.maebackup')).toBe(true);
    expect(fs.existsSync(result.outputPath)).toBe(true);
    expect(fs.statSync(result.outputPath).size).toBeGreaterThan(0);
    expect(phases).toContain('hashing');
    expect(phases).toContain('writing');
    expect(phases).toContain('done');
  });

  it('exporta backup em lote para multiplos apps Adobe', async () => {
    const home = makeTempDir();
    const dest = makeTempDir();
    const ctx = createFakePremiereEnv(home);

    const psDir = path.join(home, 'Library', 'Preferences', 'Adobe Photoshop 2025 Settings');
    fs.mkdirSync(path.join(psDir, 'Presets'), { recursive: true });
    fs.writeFileSync(path.join(psDir, 'Presets', 'Brush.abr'), 'brush');

    const prSummary = scanAdobeApp('premiere', ctx);
    const psSummary = scanAdobeApp('photoshop', ctx);

    const batch = await runBatchBackup({
      destinationDir: dest,
      format: 'folder',
      requests: [
        { summary: prSummary, selectedCategories: ['workspaces'], format: 'folder', destinationDir: dest },
        { summary: psSummary, selectedCategories: ['effect-presets'], format: 'folder', destinationDir: dest }
      ]
    });

    expect(fs.existsSync(batch.batchDir)).toBe(true);
    expect(batch.results).toHaveLength(2);
    expect(batch.totalFiles).toBe(2);
  });
});
