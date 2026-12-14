import crypto from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import type * as yauzlType from 'yauzl';
import { getAdobeAppAdapter } from './appRegistry';
import './apps/premiereAdapter';
import { convertKysXml } from './kysConverter';
import { extractLabelPrefs, injectLabelPrefs } from './prefsExtractor';
import { createDefaultOsContext } from './scanner';
import {
  BackupManifest,
  LoadedBackup,
  OsContext,
  RestorePlan,
  RestorePlanItem,
  RestoreProgress,
  RestoreRequest,
  RestoreResult,
  RollbackRecord
} from './types';

const require = createRequire(import.meta.url);
const yauzl = require('yauzl') as typeof yauzlType;

function sha256File(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', (c) => hash.update(c));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', reject);
  });
}

function assertSafeZipEntry(entryName: string, destRoot: string): string {
  if (
    entryName.includes('..') ||
    path.isAbsolute(entryName) ||
    entryName.startsWith('/') ||
    entryName.startsWith('\\')
  ) {
    throw new Error(`Zip Slip detectado na entrada: ${entryName}`);
  }
  const resolved = path.resolve(destRoot, ...entryName.split('/'));
  const normalizedRoot = path.resolve(destRoot) + path.sep;
  if (!resolved.startsWith(normalizedRoot) && resolved !== path.resolve(destRoot)) {
    throw new Error(`Zip Slip detectado na entrada: ${entryName}`);
  }
  return resolved;
}

async function extractMaebackupSafely(archivePath: string, extractDir: string): Promise<void> {
  fs.mkdirSync(extractDir, { recursive: true });
  await new Promise<void>((resolve, reject) => {
    yauzl.open(archivePath, { lazyEntries: true }, (err, zipfile) => {
      if (err || !zipfile) {
        reject(err || new Error('Falha ao abrir arquivo .maebackup'));
        return;
      }

      zipfile.readEntry();
      zipfile.on('entry', (entry) => {
        try {
          const targetPath = assertSafeZipEntry(entry.fileName, extractDir);
          if (entry.fileName.endsWith('/')) {
            fs.mkdirSync(targetPath, { recursive: true });
            zipfile.readEntry();
            return;
          }

          fs.mkdirSync(path.dirname(targetPath), { recursive: true });
          zipfile.openReadStream(entry, (streamErr, readStream) => {
            if (streamErr || !readStream) {
              zipfile.close();
              reject(streamErr || new Error(`Erro ao ler entrada ${entry.fileName}`));
              return;
            }
            const writeStream = fs.createWriteStream(targetPath);
            readStream.on('error', (e) => {
              zipfile.close();
              reject(e);
            });
            writeStream.on('error', (e) => {
              zipfile.close();
              reject(e);
            });
            writeStream.on('finish', () => zipfile.readEntry());
            readStream.pipe(writeStream);
          });
        } catch (validationErr) {
          zipfile.close();
          reject(validationErr);
        }
      });

      zipfile.on('end', () => resolve());
      zipfile.on('error', reject);
    });
  });
}

export async function loadAndValidateBackup(sourcePath: string): Promise<LoadedBackup> {
  const stat = fs.statSync(sourcePath);
  const isDir = stat.isDirectory();
  const rootDir = isDir
    ? sourcePath
    : fs.mkdtempSync(path.join(os.tmpdir(), 'mae-restore-extract-'));

  if (!isDir) {
    await extractMaebackupSafely(sourcePath, rootDir);
  }

  const manifestPath = path.join(rootDir, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    throw new Error('manifest.json não encontrado no backup.');
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as BackupManifest;
  if (!manifest.schemaVersion || !Array.isArray(manifest.files)) {
    throw new Error('manifest.json inválido ou corrompido.');
  }

  for (const entry of manifest.files) {
    const filePath = assertSafeZipEntry(entry.relativePath, rootDir);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Arquivo ausente no backup: ${entry.relativePath}`);
    }
    const actualHash = await sha256File(filePath);
    if (actualHash !== entry.sha256) {
      throw new Error(`Falha de integridade SHA-256 em: ${entry.relativePath}`);
    }
  }

  return {
    format: isDir ? 'folder' : 'archive',
    sourcePath,
    manifest,
    extractedDir: rootDir
  };
}

function isDirWritableOrCreatable(targetDir: string): boolean {
  let current = targetDir;
  while (current && !fs.existsSync(current)) {
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  try {
    fs.accessSync(current, fs.constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

function resolveTargetFilePath(
  entryRelativePath: string,
  entryScope: 'user' | 'system',
  categoryTargets: Array<{ path: string; scope: 'user' | 'system'; kind: 'dir' | 'file' }>,
  targetCtx: OsContext
): string | null {
  const pathLib = targetCtx.platform === 'win32' ? path.win32 : path.posix;

  // Se houver target de arquivo exato com o mesmo nome (ex.: Adobe Premiere Pro Prefs ou .prfpset), casa direto
  const base = path.posix.basename(entryRelativePath).replace(/^\d+_/, '');
  const exactFileTarget = categoryTargets.find(
    (t) => t.kind === 'file' && pathLib.basename(t.path) === base
  );
  if (exactFileTarget) {
    return exactFileTarget.path;
  }

  // relativePath tem formato: files/<category>/<idx>_<baseName>/<subpath...>
  const parts = entryRelativePath.split('/');
  if (parts.length < 3) return null;
  const idxPart = parts[2];
  const idx = Number(idxPart.split('_')[0]);

  const userTarget = categoryTargets.find((t) => t.kind === 'dir' && t.scope === 'user');
  let targetSpec = categoryTargets[idx] || userTarget || categoryTargets[0];
  if (!targetSpec) return null;

  // Em cross-OS (ex.: Win -> Mac), preserva escopo do usuário ou faz fallback se pasta do sistema não tiver permissão de escrita
  if (entryScope === 'user' && targetSpec.scope === 'system' && userTarget) {
    targetSpec = userTarget;
  } else if (
    targetSpec.scope === 'system' &&
    userTarget &&
    targetCtx.platform === (process.platform === 'win32' ? 'win32' : 'darwin') &&
    !isDirWritableOrCreatable(targetSpec.path)
  ) {
    targetSpec = userTarget;
  }

  if (targetSpec.kind === 'file') {
    return targetSpec.path;
  }
  const subParts = parts.slice(3);
  return pathLib.join(targetSpec.path, ...subParts);
}

export function buildRestorePlan(
  loaded: LoadedBackup,
  request: Pick<
    RestoreRequest,
    'selectedCategories' | 'excludedRelativePrefixes' | 'targetVersion' | 'targetProfileName' | 'convertKys' | 'mode'
  >,
  targetCtx: OsContext = createDefaultOsContext()
): RestorePlan {
  const adapter = getAdobeAppAdapter(loaded.manifest.appId);
  if (!adapter) {
    throw new Error(`Aplicativo não suportado: ${loaded.manifest.appId}`);
  }

  const pathLib = targetCtx.platform === 'win32' ? path.win32 : path.posix;
  const root = adapter.getInstallationsRoot(targetCtx);
  const versionDir = pathLib.join(root, request.targetVersion);
  let profilePath: string;
  if (request.targetProfileName === 'Default') {
    const nestedSettings = pathLib.join(versionDir, `${request.targetVersion} Settings`);
    profilePath =
      targetCtx.platform === 'win32' && fs.existsSync(nestedSettings) ? nestedSettings : versionDir;
  } else {
    profilePath = pathLib.join(versionDir, request.targetProfileName);
  }
  const categories = adapter.getCategories();
  const selectedSet = new Set(request.selectedCategories);
  const excludedPrefixes = request.excludedRelativePrefixes || [];
  const isCrossOs = loaded.manifest.sourceOs !== targetCtx.platform;
  const warnings: string[] = [];
  const items: RestorePlanItem[] = [];

  for (const file of loaded.manifest.files) {
    if (!selectedSet.has(file.category)) continue;
    if (
      excludedPrefixes.some(
        (prefix) => file.relativePath === prefix || file.relativePath.startsWith(`${prefix}/`)
      )
    ) {
      continue;
    }

    const catDef = categories.find((c) => c.id === file.category);
    if (!catDef) continue;

    if (catDef.compatibility === 'inventory-only' && isCrossOs) {
      items.push({
        category: file.category,
        relativePath: file.relativePath,
        targetPath: '',
        action: 'inventory-only',
        note: 'Somente inventário no modo cross-OS'
      });
      continue;
    }

    const targets = catDef.resolveTargets(targetCtx, request.targetVersion, profilePath);
    const targetPath = resolveTargetFilePath(file.relativePath, file.scope, targets, targetCtx);
    if (!targetPath) continue;

    const isKys = file.relativePath.toLowerCase().endsWith('.kys');
    const isPrefs = pathLib.basename(targetPath) === 'Adobe Premiere Pro Prefs';

    if (isCrossOs && isPrefs) {
      items.push({
        category: file.category,
        relativePath: file.relativePath,
        targetPath,
        action: 'convert',
        note: 'Extrair/injetar apenas Label Colors e Label Names'
      });
      continue;
    }

    if (isCrossOs && isKys && request.convertKys) {
      items.push({
        category: file.category,
        relativePath: file.relativePath,
        targetPath,
        action: 'convert',
        note: 'Converter atalhos Win <-> Mac'
      });
      continue;
    }

    if (isCrossOs && file.category === 'shortcuts' && !isKys) {
      warnings.push(
        'Atalhos que não são .kys (ex.: Photoshop .psp ou After Effects aeks/) não possuem conversão automática Win <-> Mac e serão copiados sem alteração.'
      );
    }

    if (request.mode === 'merge' && fs.existsSync(targetPath)) {
      items.push({
        category: file.category,
        relativePath: file.relativePath,
        targetPath,
        action: 'skip-existing',
        note: 'Mantido no modo Mesclar'
      });
      continue;
    }

    items.push({
      category: file.category,
      relativePath: file.relativePath,
      targetPath,
      action: 'copy-direct',
      ...(isCrossOs && file.category === 'shortcuts' && !isKys
        ? { note: 'Copiado sem conversão automática de modificadores' }
        : {})
    });
  }

  return {
    sourceOs: loaded.manifest.sourceOs,
    targetOs: targetCtx.platform,
    targetVersion: request.targetVersion,
    targetProfile: request.targetProfileName,
    items,
    warnings: Array.from(new Set(warnings))
  };
}

export function executeRestore(
  loaded: LoadedBackup,
  plan: RestorePlan,
  rollbacksRootDir: string,
  onProgress?: (progress: RestoreProgress) => void
): RestoreResult {
  const backupRoot = loaded.extractedDir || loaded.sourcePath;
  const rollbackId = new Date().toISOString().replace(/[:.]/g, '-');
  const snapshotDir = path.join(rollbacksRootDir, rollbackId);
  fs.mkdirSync(snapshotDir, { recursive: true });

  const backedUpFiles: RollbackRecord['backedUpFiles'] = [];
  const createdFiles: string[] = [];
  const warnings: string[] = [...plan.warnings];
  let appliedCount = 0;
  let skippedCount = 0;
  let convertedCount = 0;
  let totalBytes = 0;

  const snapshotFile = (targetPath: string, index: number) => {
    if (fs.existsSync(targetPath)) {
      const snapRel = path.posix.join('files', `${index}_${path.basename(targetPath)}`);
      const snapFull = path.join(snapshotDir, ...snapRel.split('/'));
      fs.mkdirSync(path.dirname(snapFull), { recursive: true });
      fs.copyFileSync(targetPath, snapFull);
      backedUpFiles.push({ originalTargetPath: targetPath, snapshotRelativePath: snapRel });
    } else {
      createdFiles.push(targetPath);
    }
  };

  const totalItems = plan.items.length;

  plan.items.forEach((item, idx) => {
    onProgress?.({
      phase: 'applying',
      current: idx + 1,
      total: totalItems,
      currentFile: item.relativePath
    });

    if (item.action === 'skip-existing' || item.action === 'inventory-only') {
      skippedCount++;
      return;
    }

    const srcFile = path.join(backupRoot, ...item.relativePath.split('/'));
    try {
      fs.mkdirSync(path.dirname(item.targetPath), { recursive: true });
      snapshotFile(item.targetPath, idx);

      if (item.action === 'convert' && path.basename(item.targetPath) === 'Adobe Premiere Pro Prefs') {
        const srcXml = fs.readFileSync(srcFile, 'utf-8');
        const extracted = extractLabelPrefs(srcXml);
        if (fs.existsSync(item.targetPath)) {
          const destXml = fs.readFileSync(item.targetPath, 'utf-8');
          fs.writeFileSync(item.targetPath, injectLabelPrefs(destXml, extracted), 'utf-8');
        } else {
          fs.copyFileSync(srcFile, item.targetPath);
        }
        convertedCount++;
        appliedCount++;
        totalBytes += fs.statSync(item.targetPath).size;
        return;
      }

      if (item.action === 'convert' && item.relativePath.toLowerCase().endsWith('.kys')) {
        const srcXml = fs.readFileSync(srcFile, 'utf-8');
        const originalDir = path.join(path.dirname(item.targetPath), '_original');
        fs.mkdirSync(originalDir, { recursive: true });
        fs.copyFileSync(srcFile, path.join(originalDir, path.basename(item.targetPath)));

        const converted = convertKysXml(srcXml, {
          sourceOs: plan.sourceOs,
          targetOs: plan.targetOs
        });
        warnings.push(...converted.warnings);
        fs.writeFileSync(item.targetPath, converted.xml, 'utf-8');
        convertedCount++;
        appliedCount++;
        totalBytes += fs.statSync(item.targetPath).size;
        return;
      }

      fs.copyFileSync(srcFile, item.targetPath);
      appliedCount++;
      totalBytes += fs.statSync(item.targetPath).size;
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code || 'ERR';
      warnings.push(
        `Item ignorado (${code} — link simbólico inválido ou sem permissão): ${item.targetPath}`
      );
      skippedCount++;
    }
  });

  const record: RollbackRecord = {
    id: rollbackId,
    createdAt: new Date().toISOString(),
    sourceSummary: `${loaded.manifest.sourceOs} • ${loaded.manifest.premiereVersion} • ${loaded.manifest.profileName}`,
    targetVersion: plan.targetVersion,
    targetProfile: plan.targetProfile,
    backedUpFiles,
    createdFiles,
    totalBytes
  };

  fs.writeFileSync(path.join(snapshotDir, 'rollback.json'), JSON.stringify(record, null, 2), 'utf-8');

  onProgress?.({ phase: 'done', current: totalItems, total: totalItems });

  return {
    appliedCount,
    skippedCount,
    convertedCount,
    rollbackId,
    warnings: Array.from(new Set(warnings))
  };
}

export function listRollbacks(rollbacksRootDir: string): RollbackRecord[] {
  if (!fs.existsSync(rollbacksRootDir)) return [];
  const entries = fs.readdirSync(rollbacksRootDir, { withFileTypes: true });
  const records: RollbackRecord[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const jsonPath = path.join(rollbacksRootDir, entry.name, 'rollback.json');
    if (!fs.existsSync(jsonPath)) continue;
    try {
      records.push(JSON.parse(fs.readFileSync(jsonPath, 'utf-8')) as RollbackRecord);
    } catch {
      // ignora registro corrompido
    }
  }
  return records.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function rollbackRestore(
  rollbacksRootDir: string,
  rollbackId: string,
  onProgress?: (progress: RestoreProgress) => void
): void {
  const snapshotDir = path.join(rollbacksRootDir, rollbackId);
  const jsonPath = path.join(snapshotDir, 'rollback.json');
  if (!fs.existsSync(jsonPath)) {
    throw new Error(`Snapshot de rollback não encontrado: ${rollbackId}`);
  }

  const record = JSON.parse(fs.readFileSync(jsonPath, 'utf-8')) as RollbackRecord;
  const totalSteps = record.createdFiles.length + record.backedUpFiles.length;
  let currentStep = 0;

  for (const created of record.createdFiles) {
    currentStep++;
    onProgress?.({
      phase: 'rollback',
      current: currentStep,
      total: totalSteps,
      currentFile: path.basename(created)
    });
    if (fs.existsSync(created)) {
      fs.rmSync(created, { force: true });
    }
  }

  for (const backed of record.backedUpFiles) {
    currentStep++;
    onProgress?.({
      phase: 'rollback',
      current: currentStep,
      total: totalSteps,
      currentFile: path.basename(backed.originalTargetPath)
    });
    const snapFile = path.join(snapshotDir, ...backed.snapshotRelativePath.split('/'));
    if (fs.existsSync(snapFile)) {
      fs.mkdirSync(path.dirname(backed.originalTargetPath), { recursive: true });
      fs.copyFileSync(snapFile, backed.originalTargetPath);
    }
  }

  onProgress?.({ phase: 'done', current: totalSteps, total: totalSteps });
}

export function deleteRollback(rollbacksRootDir: string, rollbackId: string): void {
  const snapshotDir = path.join(rollbacksRootDir, rollbackId);
  if (fs.existsSync(snapshotDir)) {
    fs.rmSync(snapshotDir, { recursive: true, force: true });
  }
}

export function getRollbacksTotalBytes(rollbacksRootDir: string): number {
  return listRollbacks(rollbacksRootDir).reduce((acc, rec) => acc + (rec.totalBytes || 0), 0);
}

export function pruneOldRollbacks(rollbacksRootDir: string, maxKeep: number): number {
  if (maxKeep <= 0) return 0;
  const records = listRollbacks(rollbacksRootDir);
  if (records.length <= maxKeep) return 0;
  const toDelete = records.slice(maxKeep);
  for (const rec of toDelete) {
    deleteRollback(rollbacksRootDir, rec.id);
  }
  return toDelete.length;
}
