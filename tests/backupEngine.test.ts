import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { runBackup, runBatchBackup } from '../src/core/backupEngine';
import { buildReportHtml } from '../src/core/reportHtml';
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
    expect(result.reportHtmlPath).toBe(path.join(result.outputPath, 'RELATÓRIO.html'));
    expect(fs.existsSync(result.reportHtmlPath!)).toBe(true);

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
    expect(result.reportHtmlPath).toBe(path.join(dest, 'RELATÓRIO.html'));
    expect(fs.existsSync(result.reportHtmlPath!)).toBe(true);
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

  it('gera RELATÓRIO.html completo com escape HTML, categorias copiadas e checklist de plugins manuais', () => {
    const manifest: BackupManifest = {
      schemaVersion: '1.0',
      appId: 'premiere',
      createdAt: '2026-12-14T16:40:00.000Z',
      sourceOs: 'darwin',
      premiereVersion: '26.0',
      profileName: 'Profile-<Lucas>',
      files: [
        {
          category: 'workspaces',
          scope: 'user',
          relativePath: 'files/workspaces/0_Layouts/ColorGrading.xml',
          size: 2048,
          sha256: 'abc',
          compatibility: 'portable'
        },
        {
          category: 'user-fonts',
          scope: 'user',
          relativePath: 'files/user-fonts/0_Fonts/Inter-Bold.ttf',
          size: 102400,
          sha256: 'def',
          compatibility: 'portable'
        },
        {
          category: 'cep-extensions',
          scope: 'user',
          relativePath: 'files/cep-extensions/0_extensions/composer/index.html',
          size: 512,
          sha256: 'ghi',
          compatibility: 'warning-native-binary'
        }
      ],
      cepAlerts: [
        {
          id: 'com.misterhorse.composer',
          name: 'Premiere Composer',
          version: '3.2.0',
          path: '/ext/composer',
          scope: 'user',
          nativeBinaries: ['helper.dylib']
        }
      ],
      nativeInventory: [
        { kind: 'mediacore', name: 'FilmConvert.plugin', sourcePath: '/Library/MediaCore/FilmConvert.plugin' },
        { kind: 'vst3', name: 'Accentize-dxRevivePro.vst3', sourcePath: '/Library/Audio/Plug-Ins/VST3/Accentize-dxRevivePro.vst3', displayName: 'dxRevivePro', vendor: 'Accentize' },
        { kind: 'au', name: 'Accentize-dxRevivePro.component', sourcePath: '/Library/Audio/Plug-Ins/Components/Accentize-dxRevivePro.component', displayName: 'dxRevivePro', vendor: 'Accentize' },
        { kind: 'au', name: 'ASAF Channels.component', sourcePath: '/Library/Audio/Plug-Ins/Components/ASAF Channels.component' },
        { kind: 'au', name: 'ASAF Export.component', sourcePath: '/Library/Audio/Plug-Ins/Components/ASAF Export.component' },
        { kind: 'uxp', name: 'Frame.io', sourcePath: '/Library/UXP/Frame.io' }
      ]
    };

    const html = buildReportHtml(manifest);
    expect(html).toContain('<!doctype html>');
    expect(html).toContain('Profile-&lt;Lucas&gt;');
    expect(html).not.toContain('Profile-<Lucas>');
    expect(html).toContain('ColorGrading.xml');
    expect(html).toContain('Inter-Bold.ttf');
    expect(html).toContain('Premiere Composer');
    expect(html).toContain('FilmConvert');
    expect(html).toContain('dxRevivePro');
    expect(html).toContain('Plugin de Áudio • Accentize');
    expect(html).toContain('ASAF (2 módulos)');
    expect(html).toContain('Ver detalhes técnicos');
    expect(html).toContain('Frame.io');
    expect(html).toContain('Programas e plugins para instalar manualmente');
    expect(html).toContain('type="checkbox"');
  });

  it('gera REPORT.html em ingles quando lang=en-US', async () => {
    const home = makeTempDir();
    const dest = makeTempDir();
    const ctx = createFakePremiereEnv(home);
    const summary = scanAdobeApp('premiere', ctx);

    const result = await runBackup({
      summary,
      selectedCategories: ['workspaces'],
      format: 'folder',
      destinationDir: dest,
      lang: 'en-US'
    });

    expect(result.reportHtmlPath).toBe(path.join(result.outputPath, 'REPORT.html'));
    const html = fs.readFileSync(result.reportHtmlPath!, 'utf-8');
    expect(html).toContain('lang="en-US"');
    expect(html).toContain('Backup Report');
    expect(html).toContain('Items copied in backup');
  });

  it('respeita excludedPaths ao exportar itens individuais selecionados', async () => {
    const home = makeTempDir();
    const dest = makeTempDir();
    const ctx = createFakePremiereEnv(home);
    const layoutsDir = path.join(home, 'Documents', 'Adobe', 'Premiere Pro', '25.0', 'Profile-Lucas', 'Layouts');
    fs.writeFileSync(path.join(layoutsDir, 'Audio.xml'), '<workspace>Audio</workspace>');

    const summary = scanAdobeApp('premiere', ctx);
    const wsCat = summary.categories.find((c) => c.categoryId === 'workspaces')!;
    expect((wsCat.entries || []).length).toBe(2);

    const result = await runBackup({
      summary,
      selectedCategories: ['workspaces'],
      excludedPaths: [path.join(layoutsDir, 'Audio.xml')],
      format: 'folder',
      destinationDir: dest
    });

    expect(result.totalFiles).toBe(1);
  });
});
