import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { XMLParser } from 'fast-xml-parser';
import { getAdobeAppAdapter } from './appRegistry';
import './apps/premiereAdapter';
import './apps/afterEffectsAdapter';
import './apps/photoshopAdapter';
import './apps/illustratorAdapter';
import {
  AdobeAppAdapter,
  AdobeAppId,
  AppInstallation,
  AppProfile,
  CategoryEntryItem,
  CategoryScanResult,
  CepExtensionInfo,
  OsContext,
  ScanSummary,
  Scope
} from './types';

const IGNORED_NAMES = new Set(['.ds_store', 'thumbs.db', 'desktop.ini', '__macosx']);
const NATIVE_BINARY_EXTS = new Set(['.exe', '.dll', '.node', '.dylib', '.so']);
const FONT_EXTS = new Set(['.ttf', '.otf', '.ttc']);

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_'
});

export function createDefaultOsContext(): OsContext {
  const platform = process.platform === 'win32' ? 'win32' : 'darwin';
  const homeDir =
    platform === 'win32'
      ? process.env.USERPROFILE || os.homedir()
      : process.env.HOME || os.homedir();
  return {
    platform,
    homeDir,
    env: process.env
  };
}

function isIgnoredEntry(name: string): boolean {
  return IGNORED_NAMES.has(name.toLowerCase());
}

function walkStats(
  targetPath: string,
  allowedExts?: Set<string>,
  visitedDirs = new Set<string>()
): { fileCount: number; totalBytes: number } {
  let stat: fs.Stats;
  try {
    stat = fs.lstatSync(targetPath);
  } catch {
    return { fileCount: 0, totalBytes: 0 };
  }

  if (stat.isSymbolicLink()) {
    return { fileCount: 0, totalBytes: 0 };
  }

  if (stat.isFile()) {
    const base = path.basename(targetPath);
    if (isIgnoredEntry(base)) return { fileCount: 0, totalBytes: 0 };
    if (allowedExts && !allowedExts.has(path.extname(base).toLowerCase())) {
      return { fileCount: 0, totalBytes: 0 };
    }
    return { fileCount: 1, totalBytes: stat.size };
  }

  if (!stat.isDirectory()) return { fileCount: 0, totalBytes: 0 };

  let realDir = targetPath;
  try {
    realDir = fs.realpathSync(targetPath);
  } catch {
    return { fileCount: 0, totalBytes: 0 };
  }
  if (visitedDirs.has(realDir)) return { fileCount: 0, totalBytes: 0 };
  visitedDirs.add(realDir);

  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(targetPath, { withFileTypes: true });
  } catch {
    return { fileCount: 0, totalBytes: 0 };
  }

  let fileCount = 0;
  let totalBytes = 0;
  for (const entry of entries) {
    if (isIgnoredEntry(entry.name)) continue;
    const full = path.join(targetPath, entry.name);
    const sub = walkStats(full, allowedExts, visitedDirs);
    fileCount += sub.fileCount;
    totalBytes += sub.totalBytes;
  }

  return { fileCount, totalBytes };
}

function findNativeBinaries(extDir: string, rootDir = extDir): string[] {
  const found: string[] = [];
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(extDir, { withFileTypes: true });
  } catch {
    return found;
  }

  for (const entry of entries) {
    if (isIgnoredEntry(entry.name)) continue;
    const full = path.join(extDir, entry.name);
    if (entry.isSymbolicLink()) continue;

    if (entry.isDirectory()) {
      if (entry.name.toLowerCase() === '.venv') {
        found.push(path.relative(rootDir, full).replace(/\\/g, '/'));
        continue;
      }
      found.push(...findNativeBinaries(full, rootDir));
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (NATIVE_BINARY_EXTS.has(ext)) {
        found.push(path.relative(rootDir, full).replace(/\\/g, '/'));
      }
    }
  }
  return found;
}

export function scanCepExtensionsDir(dirPath: string, scope: Scope): CepExtensionInfo[] {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dirPath, { withFileTypes: true });
  } catch {
    return [];
  }

  const results: CepExtensionInfo[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory() || isIgnoredEntry(entry.name)) continue;
    const extRoot = path.join(dirPath, entry.name);
    const manifestPath = path.join(extRoot, 'CSXS', 'manifest.xml');

    let id = entry.name;
    let name = entry.name;
    let version = '0.0.0';

    if (fs.existsSync(manifestPath)) {
      try {
        const xmlRaw = fs.readFileSync(manifestPath, 'utf-8');
        const parsed = xmlParser.parse(xmlRaw) as {
          ExtensionManifest?: {
            '@_ExtensionBundleId'?: string;
            '@_ExtensionBundleName'?: string;
            '@_ExtensionBundleVersion'?: string;
          };
        };
        const manifest = parsed.ExtensionManifest;
        if (manifest) {
          id = manifest['@_ExtensionBundleId'] || id;
          name = manifest['@_ExtensionBundleName'] || name;
          version = manifest['@_ExtensionBundleVersion'] || version;
        }
      } catch {
        // Mantem fallback com nome da pasta se manifest.xml for invalido
      }
    }

    results.push({
      id,
      name,
      version,
      path: extRoot,
      scope,
      nativeBinaries: findNativeBinaries(extRoot)
    });
  }

  return results;
}

function discoverProfiles(versionDir: string, version: string): AppProfile[] {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(versionDir, { withFileTypes: true });
  } catch {
    return [];
  }

  const found = entries
    .filter((entry) => entry.isDirectory() && entry.name.startsWith('Profile-'))
    .map((entry) => ({
      name: entry.name,
      version,
      path: path.join(versionDir, entry.name)
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  if (found.length === 0) {
    // No Windows, Photoshop aninha em "<version>/<version> Settings"
    const nestedSettings = entries.find(
      (entry) =>
        entry.isDirectory() && entry.name.toLowerCase() === `${version.toLowerCase()} settings`
    );
    const defaultPath = nestedSettings ? path.join(versionDir, nestedSettings.name) : versionDir;
    return [{ name: 'Default', version, path: defaultPath }];
  }
  return found;
}

export function discoverInstallations(
  adapter: AdobeAppAdapter,
  ctx: OsContext
): AppInstallation[] {
  const root = adapter.getInstallationsRoot(ctx);
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(root, { withFileTypes: true });
  } catch {
    return [];
  }

  const installations: AppInstallation[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const { supported, majorVersion } = adapter.isSupportedVersion(entry.name);
    if (!supported) continue;

    const versionPath = path.join(root, entry.name);
    const profiles = discoverProfiles(versionPath, entry.name);
    installations.push({
      appId: adapter.info.id,
      version: entry.name,
      majorVersion,
      basePath: versionPath,
      profiles
    });
  }

  return installations.sort((a, b) => b.majorVersion - a.majorVersion || b.version.localeCompare(a.version));
}

function collectCategoryEntries(
  targetPath: string,
  allowedExts?: Set<string>
): CategoryEntryItem[] {
  let stat: fs.Stats;
  try {
    stat = fs.lstatSync(targetPath);
  } catch {
    return [];
  }
  if (stat.isSymbolicLink()) return [];
  if (stat.isFile()) {
    const base = path.basename(targetPath);
    if (isIgnoredEntry(base)) return [];
    if (allowedExts && !allowedExts.has(path.extname(base).toLowerCase())) return [];
    return [{ name: base, path: targetPath, size: stat.size, isDirectory: false }];
  }
  if (!stat.isDirectory()) return [];

  let children: fs.Dirent[];
  try {
    children = fs.readdirSync(targetPath, { withFileTypes: true });
  } catch {
    return [];
  }

  const items: CategoryEntryItem[] = [];
  for (const child of children) {
    if (isIgnoredEntry(child.name) || child.isSymbolicLink()) continue;
    const full = path.join(targetPath, child.name);
    if (child.isFile()) {
      if (allowedExts && !allowedExts.has(path.extname(child.name).toLowerCase())) continue;
      try {
        items.push({
          name: child.name,
          path: full,
          size: fs.statSync(full).size,
          isDirectory: false
        });
      } catch {
        // Ignora arquivo inacessível
      }
    } else if (child.isDirectory()) {
      const sub = walkStats(full, allowedExts);
      if (
        sub.fileCount > 0 ||
        child.name.endsWith('.vst3') ||
        child.name.endsWith('.component') ||
        child.name.endsWith('.plugin')
      ) {
        items.push({
          name: child.name,
          path: full,
          size: sub.totalBytes,
          isDirectory: true
        });
      }
    }
  }
  return items;
}

export function scanProfileCategories(
  adapter: AdobeAppAdapter,
  ctx: OsContext,
  version: string,
  profilePath: string
): CategoryScanResult[] {
  return adapter.getCategories().map((cat) => {
    const targets = cat.resolveTargets(ctx, version, profilePath);
    const allowedExts = cat.id === 'user-fonts' ? FONT_EXTS : undefined;

    let fileCount = 0;
    let totalBytes = 0;
    const existingPaths: string[] = [];
    let hasSystemPaths = false;
    const cepExtensions: CepExtensionInfo[] = [];
    const entries: CategoryEntryItem[] = [];

    for (const target of targets) {
      if (target.scope === 'system') hasSystemPaths = true;
      if (!fs.existsSync(target.path)) continue;

      existingPaths.push(target.path);
      const stats = walkStats(target.path, allowedExts);
      fileCount += stats.fileCount;
      totalBytes += stats.totalBytes;

      if (cat.id === 'cep-extensions' && target.kind === 'dir') {
        const scannedCeps = scanCepExtensionsDir(target.path, target.scope);
        cepExtensions.push(...scannedCeps);
        for (const ext of scannedCeps) {
          const extStats = walkStats(ext.path);
          entries.push({
            name: ext.version ? `${ext.name} (v${ext.version})` : ext.name,
            path: ext.path,
            size: extStats.totalBytes,
            isDirectory: true,
            ...(ext.nativeBinaries.length > 0 ? { hasNativeBinaries: true } : {})
          });
        }
      } else {
        entries.push(...collectCategoryEntries(target.path, allowedExts));
      }
    }

    entries.sort((a, b) => a.name.localeCompare(b.name));
    const scope: Scope = targets.every((t) => t.scope === 'system') ? 'system' : 'user';

    return {
      categoryId: cat.id,
      scope,
      hasSystemPaths,
      compatibility: cat.compatibility,
      paths: existingPaths.length > 0 ? existingPaths : targets.map((t) => t.path),
      fileCount,
      totalBytes,
      selectedByDefault: cat.selectedByDefault,
      cepExtensions: cat.id === 'cep-extensions' ? cepExtensions : undefined,
      entries
    };
  });
}

export function scanAdobeApp(
  appId: AdobeAppId,
  ctx: OsContext = createDefaultOsContext(),
  requestedVersion?: string,
  requestedProfileName?: string
): ScanSummary {
  const adapter = getAdobeAppAdapter(appId);
  if (!adapter) {
    throw new Error(`Aplicativo nao registrado: ${appId}`);
  }

  const installations = discoverInstallations(adapter, ctx);
  const selectedInst =
    installations.find((i) => i.version === requestedVersion) || installations[0];
  const selectedProfile =
    selectedInst?.profiles.find((p) => p.name === requestedProfileName) ||
    selectedInst?.profiles[0];

  const categories =
    selectedInst && selectedProfile
      ? scanProfileCategories(adapter, ctx, selectedInst.version, selectedProfile.path)
      : [];

  return {
    appId,
    platform: ctx.platform,
    installations,
    activeVersion: selectedInst?.version,
    activeProfile: selectedProfile,
    categories,
    scannedAt: new Date().toISOString()
  };
}

export function scanManualProfileFolder(
  appId: AdobeAppId,
  manualProfilePath: string,
  ctx: OsContext = createDefaultOsContext()
): ScanSummary {
  const adapter = getAdobeAppAdapter(appId);
  if (!adapter) {
    throw new Error(`Aplicativo nao registrado: ${appId}`);
  }

  const folderName = path.basename(manualProfilePath);
  const parentVersion = path.basename(path.dirname(manualProfilePath));
  const versionCheck = adapter.isSupportedVersion(parentVersion);
  const version = versionCheck.supported ? parentVersion : '25.0';

  const manualProfile: AppProfile = {
    name: folderName,
    version,
    path: manualProfilePath
  };

  const manualInstallation: AppInstallation = {
    appId,
    version,
    majorVersion: versionCheck.supported ? versionCheck.majorVersion : 25,
    basePath: path.dirname(manualProfilePath),
    profiles: [manualProfile]
  };

  return {
    appId,
    platform: ctx.platform,
    installations: [manualInstallation],
    activeVersion: version,
    activeProfile: manualProfile,
    categories: scanProfileCategories(adapter, ctx, version, manualProfilePath),
    scannedAt: new Date().toISOString(),
    isManualFolder: true
  };
}
