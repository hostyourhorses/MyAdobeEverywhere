import crypto from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import type * as archiverType from 'archiver';

const require = createRequire(import.meta.url);
const archiverPkg = require('archiver') as {
  ZipArchive: new (opts?: { zlib?: { level?: number } }) => archiverType.Archiver;
};
import {
  BackupFileEntry,
  BackupManifest,
  BackupProgress,
  BackupRequest,
  BackupResult,
  BatchBackupRequest,
  BatchBackupResult,
  CategoryScanResult,
  CepExtensionInfo,
  NativeInventoryItem
} from './types';
import { buildReportHtml } from './reportHtml';

const IGNORED_NAMES = new Set(['.ds_store', 'thumbs.db', 'desktop.ini', '__macosx']);
const FONT_EXTS = new Set(['.ttf', '.otf', '.ttc']);

function isIgnored(name: string): boolean {
  return IGNORED_NAMES.has(name.toLowerCase());
}

function hashFileSha256(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', reject);
  });
}

function collectFilesFromTarget(
  targetPath: string,
  baseName: string,
  allowedExts?: Set<string>,
  visited = new Set<string>()
): Array<{ sourcePath: string; relPath: string; size: number }> {
  let stat: fs.Stats;
  try {
    stat = fs.lstatSync(targetPath);
  } catch {
    return [];
  }

  if (stat.isSymbolicLink()) return [];

  if (stat.isFile()) {
    const fileName = path.basename(targetPath);
    if (isIgnored(fileName)) return [];
    if (allowedExts && !allowedExts.has(path.extname(fileName).toLowerCase())) return [];
    return [{ sourcePath: targetPath, relPath: baseName.replace(/\\/g, '/'), size: stat.size }];
  }

  if (!stat.isDirectory()) return [];

  let realDir = targetPath;
  try {
    realDir = fs.realpathSync(targetPath);
  } catch {
    return [];
  }
  if (visited.has(realDir)) return [];
  visited.add(realDir);

  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(targetPath, { withFileTypes: true });
  } catch {
    return [];
  }

  const collected: Array<{ sourcePath: string; relPath: string; size: number }> = [];
  for (const entry of entries) {
    if (isIgnored(entry.name)) continue;
    const full = path.join(targetPath, entry.name);
    const nextRel = path.posix.join(baseName.replace(/\\/g, '/'), entry.name);
    collected.push(...collectFilesFromTarget(full, nextRel, allowedExts, visited));
  }
  return collected;
}

const PLUGIN_EXTS = new Set(['.vst3', '.component', '.plugin', '.bundle', '.aex', '.prm', '.dll', '.so', '.dylib']);

function isNativePluginEntry(
  kind: NativeInventoryItem['kind'],
  entry: fs.Dirent
): boolean {
  if (kind === 'uxp') {
    return entry.isDirectory();
  }
  if (entry.isDirectory()) return true;
  if (entry.isFile()) {
    return PLUGIN_EXTS.has(path.extname(entry.name).toLowerCase());
  }
  return false;
}

function readPluginBundleMetadata(
  entryPath: string
): Pick<NativeInventoryItem, 'displayName' | 'vendor' | 'bundleId' | 'version'> {
  const meta: Pick<NativeInventoryItem, 'displayName' | 'vendor' | 'bundleId' | 'version'> = {};

  // 1. Padrão oficial VST3 (moduleinfo.json)
  for (const rel of ['Contents/Resources/moduleinfo.json', 'moduleinfo.json']) {
    const jsonPath = path.join(entryPath, ...rel.split('/'));
    if (fs.existsSync(jsonPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(jsonPath, 'utf-8')) as {
          Name?: string;
          Vendor?: string;
          Version?: string;
        };
        if (parsed.Name) meta.displayName = parsed.Name.trim();
        if (parsed.Vendor) meta.vendor = parsed.Vendor.trim();
        if (parsed.Version) meta.version = parsed.Version.trim();
        break;
      } catch {
        // Ignora JSON inválido
      }
    }
  }

  // 2. Bundle macOS (Contents/Info.plist XML)
  const plistPath = path.join(entryPath, 'Contents', 'Info.plist');
  if (fs.existsSync(plistPath)) {
    try {
      const raw = fs.readFileSync(plistPath, 'utf-8');
      const map = new Map<string, string>();
      const pairRegex = /<key>([^<]+)<\/key>\s*<string>([^<]*)<\/string>/g;
      let match: RegExpExecArray | null;
      while ((match = pairRegex.exec(raw)) !== null) {
        map.set(match[1].trim(), match[2].trim());
      }
      if (!meta.displayName) {
        meta.displayName = map.get('CFBundleDisplayName') || map.get('CFBundleName');
      }
      if (!meta.bundleId) {
        meta.bundleId = map.get('CFBundleIdentifier');
      }
      if (!meta.version) {
        meta.version = map.get('CFBundleShortVersionString') || map.get('CFBundleVersion');
      }
    } catch {
      // Ignora plist binário ou inválido
    }
  }

  return meta;
}

function buildNativeInventory(categories: CategoryScanResult[]): NativeInventoryItem[] {
  const items: NativeInventoryItem[] = [];
  for (const cat of categories) {
    if (cat.categoryId !== 'native-plugins' && cat.categoryId !== 'uxp-plugins') continue;
    for (const dirPath of cat.paths) {
      let entries: fs.Dirent[];
      try {
        entries = fs.readdirSync(dirPath, { withFileTypes: true });
      } catch {
        continue;
      }
      const lower = dirPath.toLowerCase();
      const kind: NativeInventoryItem['kind'] =
        cat.categoryId === 'uxp-plugins'
          ? 'uxp'
          : lower.includes('vst3')
            ? 'vst3'
            : lower.includes('components')
              ? 'au'
              : 'mediacore';
      for (const entry of entries) {
        if (isIgnored(entry.name)) continue;
        if (!isNativePluginEntry(kind, entry)) continue;
        const sourcePath = path.join(dirPath, entry.name);
        const metadata = entry.isDirectory() ? readPluginBundleMetadata(sourcePath) : {};
        items.push({
          kind,
          name: entry.name,
          sourcePath,
          ...metadata
        });
      }
    }
  }
  return items;
}

function buildReportMarkdown(manifest: BackupManifest): string {
  const totalBytes = manifest.files.reduce((acc, f) => acc + f.size, 0);
  const lines: string[] = [
    '# Relatório de Backup — MyAdobeEverywhere (MAe)',
    '',
    `- **Aplicativo:** ${manifest.appId}`,
    `- **Versão:** ${manifest.premiereVersion}`,
    `- **Perfil:** ${manifest.profileName}`,
    `- **OS de Origem:** ${manifest.sourceOs}`,
    `- **Data:** ${manifest.createdAt}`,
    `- **Total de arquivos:** ${manifest.files.length} (${totalBytes} bytes)`,
    ''
  ];

  if (manifest.cepAlerts.length > 0) {
    lines.push('## Alertas de Extensões CEP');
    for (const ext of manifest.cepAlerts) {
      const bins = ext.nativeBinaries.length > 0 ? `Binários: ${ext.nativeBinaries.join(', ')}` : 'Sem binários nativos';
      lines.push(`- **${ext.name}** (${ext.id} v${ext.version}): ${bins}`);
    }
    lines.push('');
  }

  if (manifest.nativeInventory.length > 0) {
    lines.push('## Inventário de Plugins Nativos & UXP (Reinstalar no destino se cross-OS)');
    for (const item of manifest.nativeInventory) {
      lines.push(`- [${item.kind.toUpperCase()}] ${item.name} — \`${item.sourcePath}\``);
    }
    lines.push('');
  }

  return lines.join('\n');
}

function makeTimestampTag(): string {
  return new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
}

function isPathExcluded(filePath: string, excludedSet: Set<string>): boolean {
  if (excludedSet.size === 0) return false;
  if (excludedSet.has(filePath)) return true;
  for (const excluded of excludedSet) {
    if (filePath.startsWith(excluded + path.sep) || filePath.startsWith(excluded + '/')) {
      return true;
    }
  }
  return false;
}

export async function runBackup(
  request: BackupRequest,
  onProgress?: (progress: BackupProgress) => void
): Promise<BackupResult> {
  const selectedSet = new Set(request.selectedCategories);
  const excludedSet = new Set(request.excludedPaths || []);
  const selectedCats = request.summary.categories.filter((c) => selectedSet.has(c.categoryId));

  onProgress?.({ phase: 'collecting', current: 0, total: selectedCats.length });

  const rawFiles: Array<{
    category: CategoryScanResult['categoryId'];
    scope: CategoryScanResult['scope'];
    compatibility: CategoryScanResult['compatibility'];
    sourcePath: string;
    relativePath: string;
    size: number;
  }> = [];

  for (const cat of selectedCats) {
    if (cat.compatibility === 'inventory-only') continue;
    const allowedExts = cat.categoryId === 'user-fonts' ? FONT_EXTS : undefined;
    cat.paths.forEach((targetPath, idx) => {
      if (!fs.existsSync(targetPath)) return;
      const baseFolder = path.posix.join('files', cat.categoryId, `${idx}_${path.basename(targetPath)}`);
      const found = collectFilesFromTarget(targetPath, baseFolder, allowedExts);
      for (const f of found) {
        if (isPathExcluded(f.sourcePath, excludedSet)) continue;
        rawFiles.push({
          category: cat.categoryId,
          scope: cat.scope,
          compatibility: cat.compatibility,
          sourcePath: f.sourcePath,
          relativePath: f.relPath,
          size: f.size
        });
      }
    });
  }

  const hashedEntries: BackupFileEntry[] = [];
  for (let i = 0; i < rawFiles.length; i++) {
    const item = rawFiles[i];
    if (i % 25 === 0 || i === rawFiles.length - 1) {
      onProgress?.({
        phase: 'hashing',
        current: i + 1,
        total: rawFiles.length,
        currentFile: item.relativePath
      });
    }
    const sha256 = await hashFileSha256(item.sourcePath);
    hashedEntries.push({ ...item, sha256 });
    if (i % 100 === 99) {
      await new Promise<void>((r) => setImmediate(r));
    }
  }

  const cepAlerts: CepExtensionInfo[] = (
    selectedCats.find((c) => c.categoryId === 'cep-extensions')?.cepExtensions || []
  ).filter((ext) => !isPathExcluded(ext.path, excludedSet));
  const nativeInventory = buildNativeInventory(selectedCats).filter(
    (item) => !isPathExcluded(item.sourcePath, excludedSet)
  );

  const manifest: BackupManifest = {
    schemaVersion: '1.0',
    appId: request.summary.appId,
    createdAt: new Date().toISOString(),
    sourceOs: request.summary.platform,
    premiereVersion: request.summary.activeVersion || 'unknown',
    profileName: request.summary.activeProfile?.name || 'Profile-Default',
    files: hashedEntries.map(({ sourcePath: _s, ...rest }) => rest),
    cepAlerts,
    nativeInventory
  };

  const lang = request.lang || 'pt-BR';
  const reportContent = buildReportMarkdown(manifest);
  const reportHtmlContent = buildReportHtml(manifest, lang);
  const reportHtmlFileName = lang === 'en-US' ? 'REPORT.html' : 'RELATÓRIO.html';
  const manifestJson = JSON.stringify(manifest, null, 2);
  const baseName = `MAe-Backup-${manifest.appId}-${manifest.premiereVersion}-${makeTimestampTag()}`;
  const totalBytes = hashedEntries.reduce((acc, f) => acc + f.size, 0);

  fs.mkdirSync(request.destinationDir, { recursive: true });

  if (request.format === 'folder') {
    const outputDir = path.join(request.destinationDir, baseName);
    fs.mkdirSync(outputDir, { recursive: true });

    for (let i = 0; i < hashedEntries.length; i++) {
      const entry = hashedEntries[i];
      if (i % 25 === 0 || i === hashedEntries.length - 1) {
        onProgress?.({
          phase: 'writing',
          current: i + 1,
          total: hashedEntries.length,
          currentFile: entry.relativePath
        });
      }
      const destFile = path.join(outputDir, ...entry.relativePath.split('/'));
      fs.mkdirSync(path.dirname(destFile), { recursive: true });
      fs.copyFileSync(entry.sourcePath, destFile);
      if (i % 50 === 49) {
        await new Promise<void>((r) => setImmediate(r));
      }
    }

    const manifestPath = path.join(outputDir, 'manifest.json');
    const reportPath = path.join(outputDir, 'REPORT.md');
    const reportHtmlPath = path.join(outputDir, reportHtmlFileName);
    fs.writeFileSync(manifestPath, manifestJson, 'utf-8');
    fs.writeFileSync(reportPath, reportContent, 'utf-8');
    fs.writeFileSync(reportHtmlPath, reportHtmlContent, 'utf-8');

    onProgress?.({ phase: 'done', current: hashedEntries.length, total: hashedEntries.length });

    return {
      format: 'folder',
      outputPath: outputDir,
      manifestPath,
      reportPath,
      reportHtmlPath,
      totalFiles: hashedEntries.length,
      totalBytes
    };
  }

  // Formato 'archive' (.maebackup ZIP streaming via archiver)
  const archivePath = path.join(request.destinationDir, `${baseName}.maebackup`);
  onProgress?.({
    phase: 'writing',
    current: 0,
    total: hashedEntries.length
  });

  await new Promise<void>((resolve, reject) => {
    const output = fs.createWriteStream(archivePath);
    const archive = new archiverPkg.ZipArchive({ zlib: { level: 6 } });
    let writtenCount = 0;

    output.on('close', () => resolve());
    output.on('error', reject);
    archive.on('error', reject);

    archive.on('entry', (entryData: { name?: string }) => {
      if (!entryData.name || !entryData.name.startsWith('files/')) return;
      writtenCount++;
      if (writtenCount % 20 === 0 || writtenCount >= hashedEntries.length) {
        onProgress?.({
          phase: 'writing',
          current: Math.min(writtenCount, hashedEntries.length),
          total: hashedEntries.length,
          currentFile: entryData.name
        });
      }
    });

    archive.pipe(output);
    archive.append(manifestJson, { name: 'manifest.json' });
    archive.append(reportContent, { name: 'REPORT.md' });
    archive.append(reportHtmlContent, { name: reportHtmlFileName });

    hashedEntries.forEach((entry) => {
      archive.file(entry.sourcePath, { name: entry.relativePath });
    });

    void archive.finalize();
  });

  // Exporta RELATÓRIO.html / REPORT.html ao lado do .maebackup (evita sobrescrever se já houver outro na mesma pasta)
  const defaultHtmlPath = path.join(request.destinationDir, reportHtmlFileName);
  const reportHtmlPath = fs.existsSync(defaultHtmlPath)
    ? path.join(request.destinationDir, `${baseName}-${reportHtmlFileName}`)
    : defaultHtmlPath;
  fs.writeFileSync(reportHtmlPath, reportHtmlContent, 'utf-8');

  onProgress?.({ phase: 'done', current: hashedEntries.length, total: hashedEntries.length });

  return {
    format: 'archive',
    outputPath: archivePath,
    manifestPath: 'manifest.json',
    reportPath: 'REPORT.md',
    reportHtmlPath,
    totalFiles: hashedEntries.length,
    totalBytes
  };
}

export async function runBatchBackup(
  batch: BatchBackupRequest,
  onProgress?: (progress: BackupProgress) => void
): Promise<BatchBackupResult> {
  const batchDir = path.join(batch.destinationDir, `MAe-Batch-${makeTimestampTag()}`);
  fs.mkdirSync(batchDir, { recursive: true });

  const results: BatchBackupResult['results'] = [];
  let totalFiles = 0;
  let totalBytes = 0;

  for (let i = 0; i < batch.requests.length; i++) {
    const req = batch.requests[i];
    onProgress?.({
      phase: 'collecting',
      current: i + 1,
      total: batch.requests.length,
      currentFile: req.summary.appId
    });

    const result = await runBackup({
      ...req,
      format: batch.format,
      destinationDir: batchDir
    });
    results.push({ appId: req.summary.appId, result });
    totalFiles += result.totalFiles;
    totalBytes += result.totalBytes;
  }

  onProgress?.({
    phase: 'done',
    current: batch.requests.length,
    total: batch.requests.length
  });

  return {
    batchDir,
    results,
    totalFiles,
    totalBytes
  };
}
