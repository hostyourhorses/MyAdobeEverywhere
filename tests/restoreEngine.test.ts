import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { runBackup } from '../src/core/backupEngine';
import {
  buildRestorePlan,
  executeRestore,
  getRollbacksTotalBytes,
  listRollbacks,
  loadAndValidateBackup,
  pruneOldRollbacks,
  rollbackRestore
} from '../src/core/restoreEngine';
import { scanAdobeApp } from '../src/core/scanner';
import { OsContext } from '../src/core/types';

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mae-restore-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('restoreEngine', () => {
  it('migra Win -> Mac via .maebackup, converte .kys, preserva Prefs e faz Rollback em 1 clique', async () => {
    const winHome = makeTempDir();
    const macHome = makeTempDir();
    const backupDest = makeTempDir();
    const rollbacksDir = makeTempDir();

    // Origem Windows
    const winProfile = path.join(winHome, 'Documents', 'Adobe', 'Premiere Pro', '25.0', 'Profile-Lucas');
    fs.mkdirSync(path.join(winProfile, 'Layouts'), { recursive: true });
    fs.mkdirSync(path.join(winProfile, 'Mac'), { recursive: true });
    fs.writeFileSync(path.join(winProfile, 'Layouts', 'Edicao.xml'), '<layout>Win</layout>');
    fs.writeFileSync(
      path.join(winProfile, 'Mac', 'Edit.kys'),
      '<PremiereData><item><virtualkey>S</virtualkey><modifier.ctrl>true</modifier.ctrl></item></PremiereData>'
    );
    fs.writeFileSync(
      path.join(winProfile, 'Adobe Premiere Pro Prefs'),
      '<PremiereData><BE.Prefs.ScratchDisk>C:\\Scratch</BE.Prefs.ScratchDisk><BE.Prefs.LabelColors.0>999</BE.Prefs.LabelColors.0></PremiereData>'
    );

    const winCtx: OsContext = {
      platform: 'darwin',
      homeDir: winHome,
      env: {}
    };
    const summary = scanAdobeApp('premiere', winCtx);
    // Simula que o backup veio de Windows (pastas Layouts, Win e Prefs)
    const backup = await runBackup({
      summary,
      selectedCategories: ['workspaces', 'shortcuts', 'labels-prefs'],
      format: 'archive',
      destinationDir: backupDest
    });

    // Destino macOS com Prefs proprio existente
    const macProfile = path.join(macHome, 'Documents', 'Adobe', 'Premiere Pro', '26.0', 'Profile-Mac');
    fs.mkdirSync(macProfile, { recursive: true });
    const macPrefsPath = path.join(macProfile, 'Adobe Premiere Pro Prefs');
    fs.writeFileSync(
      macPrefsPath,
      '<PremiereData><BE.Prefs.ScratchDisk>/Users/Lucas/Scratch</BE.Prefs.ScratchDisk></PremiereData>'
    );

    const macCtx: OsContext = { platform: 'darwin', homeDir: macHome, env: {} };
    const loaded = await loadAndValidateBackup(backup.outputPath);
    loaded.manifest.sourceOs = 'win32';
    const plan = buildRestorePlan(
      loaded,
      {
        selectedCategories: ['workspaces', 'shortcuts', 'labels-prefs'],
        targetVersion: '26.0',
        targetProfileName: 'Profile-Mac',
        convertKys: true,
        mode: 'merge'
      },
      macCtx
    );

    const res = executeRestore(loaded, plan, rollbacksDir);
    expect(res.appliedCount).toBe(3);
    expect(res.convertedCount).toBe(2);

    // Verifica .kys convertido + _original
    const macKys = path.join(macProfile, 'Mac', 'Edit.kys');
    expect(fs.existsSync(macKys)).toBe(true);
    expect(fs.readFileSync(macKys, 'utf-8')).toContain('<modifier.meta>true</modifier.meta>');
    expect(fs.existsSync(path.join(macProfile, 'Mac', '_original', 'Edit.kys'))).toBe(true);

    // Verifica Prefs preservando ScratchDisk do Mac e injetando LabelColors
    const updatedPrefs = fs.readFileSync(macPrefsPath, 'utf-8');
    expect(updatedPrefs).toContain('/Users/Lucas/Scratch');
    expect(updatedPrefs).toContain('<BE.Prefs.LabelColors.0>999</BE.Prefs.LabelColors.0>');

    // Verifica Rollback em 1 clique
    const rollbacks = listRollbacks(rollbacksDir);
    expect(rollbacks).toHaveLength(1);
    rollbackRestore(rollbacksDir, res.rollbackId);

    expect(fs.existsSync(path.join(macProfile, 'Layouts', 'Edicao.xml'))).toBe(false);
    expect(fs.readFileSync(macPrefsPath, 'utf-8')).not.toContain('<BE.Prefs.LabelColors.0>999</BE.Prefs.LabelColors.0>');
  });

  it('rejeita backup com checksum SHA-256 adulterado', async () => {
    const home = makeTempDir();
    const dest = makeTempDir();
    const profile = path.join(home, 'Documents', 'Adobe', 'Premiere Pro', '25.0', 'Profile-Lucas');
    fs.mkdirSync(path.join(profile, 'Layouts'), { recursive: true });
    fs.writeFileSync(path.join(profile, 'Layouts', 'A.xml'), '<a />');

    const ctx: OsContext = { platform: 'darwin', homeDir: home, env: {} };
    const summary = scanAdobeApp('premiere', ctx);
    const backup = await runBackup({
      summary,
      selectedCategories: ['workspaces'],
      format: 'folder',
      destinationDir: dest
    });

    const copiedFile = path.join(backup.outputPath, 'files', 'workspaces', '0_Layouts', 'A.xml');
    fs.writeFileSync(copiedFile, '<tampered />');

    await expect(loadAndValidateBackup(backup.outputPath)).rejects.toThrow(/SHA-256/i);
  });

  it('emite progresso em executeRestore/rollbackRestore e avisa sobre atalhos nao-.kys em cross-OS', async () => {
    const psHome = makeTempDir();
    const macHome = makeTempDir();
    const dest = makeTempDir();
    const rollbacksDir = makeTempDir();

    const psSettings = path.join(psHome, 'Library', 'Preferences', 'Adobe Photoshop 2025 Settings');
    fs.mkdirSync(psSettings, { recursive: true });
    fs.writeFileSync(path.join(psSettings, 'Keyboard Shortcuts.psp'), 'binary-psp');

    const psCtx: OsContext = { platform: 'darwin', homeDir: psHome, env: {} };
    const summary = scanAdobeApp('photoshop', psCtx);
    const backup = await runBackup({
      summary,
      selectedCategories: ['shortcuts'],
      format: 'folder',
      destinationDir: dest
    });

    const loaded = await loadAndValidateBackup(backup.outputPath);
    loaded.manifest.sourceOs = 'win32';
    const plan = buildRestorePlan(
      loaded,
      {
        selectedCategories: ['shortcuts'],
        targetVersion: 'Adobe Photoshop 2025 Settings',
        targetProfileName: 'Default',
        convertKys: true,
        mode: 'merge'
      },
      { platform: 'darwin', homeDir: macHome, env: {} }
    );

    expect(plan.warnings.some((w) => w.includes('.kys'))).toBe(true);
    expect(plan.items[0].action).toBe('copy-direct');
    expect(plan.items[0].note).toContain('sem conversão');

    const restoreEvents: string[] = [];
    const res = executeRestore(loaded, plan, rollbacksDir, (p) => {
      restoreEvents.push(`${p.phase}:${p.current}/${p.total}`);
    });
    expect(restoreEvents).toEqual(['applying:1/1', 'done:1/1']);

    const rollbackEvents: string[] = [];
    rollbackRestore(rollbacksDir, res.rollbackId, (p) => {
      rollbackEvents.push(`${p.phase}:${p.current}/${p.total}`);
    });
    expect(rollbackEvents).toEqual(['rollback:1/1', 'done:1/1']);
  });

  it('calcula tamanho total e remove snapshots excedentes em pruneOldRollbacks', () => {
    const rollbacksDir = makeTempDir();
    const makeSnap = (id: string, createdAt: string, totalBytes: number) => {
      const dir = path.join(rollbacksDir, id);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(
        path.join(dir, 'rollback.json'),
        JSON.stringify({
          id,
          createdAt,
          sourceSummary: 'darwin • 25.0 • Profile-Lucas',
          targetVersion: '25.0',
          targetProfile: 'Profile-Lucas',
          backedUpFiles: [],
          createdFiles: [],
          totalBytes
        })
      );
    };

    makeSnap('snap-1', '2026-12-01T10:00:00.000Z', 100);
    makeSnap('snap-2', '2026-12-02T10:00:00.000Z', 200);
    makeSnap('snap-3', '2026-12-03T10:00:00.000Z', 300);

    expect(getRollbacksTotalBytes(rollbacksDir)).toBe(600);
    const removed = pruneOldRollbacks(rollbacksDir, 2);
    expect(removed).toBe(1);
    expect(listRollbacks(rollbacksDir).map((r) => r.id)).toEqual(['snap-3', 'snap-2']);
    expect(getRollbacksTotalBytes(rollbacksDir)).toBe(500);
  });

  it('ignora symlink quebrado no destino sem derrubar a restauracao e registra aviso', async () => {
    const srcHome = makeTempDir();
    const dstHome = makeTempDir();
    const backupDest = makeTempDir();
    const rollbacksDir = makeTempDir();

    const srcProfile = path.join(srcHome, 'Documents', 'Adobe', 'Premiere Pro', '25.0', 'Profile-Lucas');
    fs.mkdirSync(path.join(srcProfile, 'Layouts'), { recursive: true });
    fs.writeFileSync(path.join(srcProfile, 'Layouts', 'Ok.xml'), '<ok/>');

    const srcCep = path.join(srcHome, 'Library', 'Application Support', 'Adobe', 'CEP', 'extensions', 'ext.broken', 'sub');
    fs.mkdirSync(srcCep, { recursive: true });
    fs.writeFileSync(path.join(srcCep, 'file.txt'), 'hello');

    const srcCtx: OsContext = { platform: 'darwin', homeDir: srcHome, env: {} };
    const summary = scanAdobeApp('premiere', srcCtx);
    // Isola o teste apenas nos arquivos dentro de srcHome (ignora /Library real da máquina de teste)
    summary.categories = summary.categories.map((cat) =>
      cat.categoryId === 'cep-extensions'
        ? { ...cat, paths: cat.paths.filter((p) => p.startsWith(srcHome)) }
        : cat
    );
    const backup = await runBackup({
      summary,
      selectedCategories: ['workspaces', 'cep-extensions'],
      format: 'folder',
      destinationDir: backupDest
    });

    // Cria symlink quebrado no destino para ext.broken
    const dstCepParent = path.join(dstHome, 'Library', 'Application Support', 'Adobe', 'CEP', 'extensions');
    fs.mkdirSync(dstCepParent, { recursive: true });
    fs.symlinkSync(path.join(dstHome, 'nao-existe-alvo'), path.join(dstCepParent, 'ext.broken'));

    const loaded = await loadAndValidateBackup(backup.outputPath);
    const dstCtx: OsContext = { platform: 'darwin', homeDir: dstHome, env: {} };
    const plan = buildRestorePlan(
      loaded,
      {
        selectedCategories: ['workspaces', 'cep-extensions'],
        targetVersion: '26.0',
        targetProfileName: 'Profile-Lucas',
        convertKys: false,
        mode: 'merge'
      },
      dstCtx
    );

    const res = executeRestore(loaded, plan, rollbacksDir);
    expect(res.appliedCount).toBe(1);
    expect(res.skippedCount).toBe(1);
    expect(res.warnings.some((w) => w.includes('ext.broken'))).toBe(true);
    expect(
      fs.existsSync(path.join(dstHome, 'Documents', 'Adobe', 'Premiere Pro', '26.0', 'Profile-Lucas', 'Layouts', 'Ok.xml'))
    ).toBe(true);
  });

  it('filtra itens individuais com excludedRelativePrefixes em buildRestorePlan', async () => {
    const srcHome = makeTempDir();
    const dstHome = makeTempDir();
    const backupDest = makeTempDir();

    const layoutsDir = path.join(srcHome, 'Documents', 'Adobe', 'Premiere Pro', '25.0', 'Profile-Lucas', 'Layouts');
    fs.mkdirSync(layoutsDir, { recursive: true });
    fs.writeFileSync(path.join(layoutsDir, 'Keep.xml'), '<keep/>');
    fs.writeFileSync(path.join(layoutsDir, 'Skip.xml'), '<skip/>');

    const srcCtx: OsContext = { platform: 'darwin', homeDir: srcHome, env: {} };
    const summary = scanAdobeApp('premiere', srcCtx);
    const backup = await runBackup({
      summary,
      selectedCategories: ['workspaces'],
      format: 'folder',
      destinationDir: backupDest
    });

    const loaded = await loadAndValidateBackup(backup.outputPath);
    const skipFile = loaded.manifest.files.find((f) => f.relativePath.endsWith('Skip.xml'))!;
    const dstCtx: OsContext = { platform: 'darwin', homeDir: dstHome, env: {} };
    const plan = buildRestorePlan(
      loaded,
      {
        selectedCategories: ['workspaces'],
        excludedRelativePrefixes: [skipFile.relativePath],
        targetVersion: '26.0',
        targetProfileName: 'Profile-Lucas',
        convertKys: false,
        mode: 'merge'
      },
      dstCtx
    );

    expect(plan.items).toHaveLength(1);
    expect(plan.items[0].relativePath).toContain('Keep.xml');
  });
});
