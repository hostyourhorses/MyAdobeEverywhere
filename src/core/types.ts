export type Platform = 'win32' | 'darwin';

export type AdobeAppId = 'premiere' | 'after-effects' | 'photoshop' | 'illustrator';

export type CategoryId =
  | 'workspaces'
  | 'shortcuts'
  | 'effect-presets'
  | 'sequence-presets'
  | 'export-presets'
  | 'mogrts'
  | 'luts'
  | 'labels-prefs'
  | 'cep-extensions'
  | 'uxp-plugins'
  | 'native-plugins'
  | 'user-fonts';

export type Scope = 'user' | 'system';

export type CompatibilityStatus =
  | 'portable'
  | 'needs-transform'
  | 'warning-native-binary'
  | 'inventory-only';

export interface OsContext {
  platform: Platform;
  homeDir: string;
  documentsDir?: string;
  env: Record<string, string | undefined>;
}

export interface CategoryTargetPath {
  path: string;
  scope: Scope;
  kind: 'dir' | 'file';
}

export interface CategoryDefinition {
  id: CategoryId;
  compatibility: CompatibilityStatus;
  selectedByDefault: boolean;
  resolveTargets: (ctx: OsContext, version: string, profilePath: string) => CategoryTargetPath[];
}

export interface AppProfile {
  name: string;
  path: string;
  version: string;
}

export interface AppInstallation {
  appId: AdobeAppId;
  version: string;
  majorVersion: number;
  basePath: string;
  profiles: AppProfile[];
}

export interface CepExtensionInfo {
  id: string;
  name: string;
  version: string;
  path: string;
  scope: Scope;
  nativeBinaries: string[];
}

export interface CategoryEntryItem {
  name: string;
  path: string;
  size: number;
  isDirectory: boolean;
  hasNativeBinaries?: boolean;
}

export interface CategoryScanResult {
  categoryId: CategoryId;
  scope: Scope;
  hasSystemPaths: boolean;
  compatibility: CompatibilityStatus;
  paths: string[];
  fileCount: number;
  totalBytes: number;
  selectedByDefault: boolean;
  cepExtensions?: CepExtensionInfo[];
  entries?: CategoryEntryItem[];
}

export interface ScanSummary {
  appId: AdobeAppId;
  platform: Platform;
  installations: AppInstallation[];
  activeVersion?: string;
  activeProfile?: AppProfile;
  categories: CategoryScanResult[];
  scannedAt: string;
  isManualFolder?: boolean;
}

export interface AdobeAppInfo {
  id: AdobeAppId;
  name: string;
  minVersion: number;
  available: boolean;
}

export interface AdobeAppAdapter {
  info: AdobeAppInfo;
  getInstallationsRoot: (ctx: OsContext) => string;
  getCategories: () => CategoryDefinition[];
  isSupportedVersion: (versionDirName: string) => { supported: boolean; majorVersion: number };
}

export type BackupFormat = 'folder' | 'archive';

export interface BackupFileEntry {
  category: CategoryId;
  scope: Scope;
  relativePath: string;
  sourcePath: string;
  size: number;
  sha256: string;
  compatibility: CompatibilityStatus;
}

export interface NativeInventoryItem {
  kind: 'mediacore' | 'vst3' | 'au' | 'uxp';
  name: string;
  sourcePath: string;
  displayName?: string;
  vendor?: string;
  bundleId?: string;
  version?: string;
}

export interface BackupManifest {
  schemaVersion: string;
  appId: AdobeAppId;
  createdAt: string;
  sourceOs: Platform;
  premiereVersion: string;
  profileName: string;
  files: Array<Omit<BackupFileEntry, 'sourcePath'>>;
  cepAlerts: CepExtensionInfo[];
  nativeInventory: NativeInventoryItem[];
}

export interface BackupProgress {
  phase: 'collecting' | 'hashing' | 'writing' | 'done';
  current: number;
  total: number;
  currentFile?: string;
}

export interface BackupRequest {
  summary: ScanSummary;
  selectedCategories: CategoryId[];
  excludedPaths?: string[];
  format: BackupFormat;
  destinationDir: string;
  lang?: 'pt-BR' | 'en-US';
}

export interface BackupResult {
  format: BackupFormat;
  outputPath: string;
  manifestPath: string;
  reportPath: string;
  reportHtmlPath?: string;
  totalFiles: number;
  totalBytes: number;
}

export interface BatchBackupRequest {
  requests: BackupRequest[];
  destinationDir: string;
  format: BackupFormat;
}

export interface BatchBackupResult {
  batchDir: string;
  results: Array<{ appId: AdobeAppId; result: BackupResult }>;
  totalFiles: number;
  totalBytes: number;
}

export interface LoadedBackup {
  format: BackupFormat;
  sourcePath: string;
  manifest: BackupManifest;
  extractedDir?: string;
}

export type RestoreActionKind = 'copy-direct' | 'convert' | 'create-dir' | 'skip-existing' | 'inventory-only';

export interface RestorePlanItem {
  category: CategoryId;
  relativePath: string;
  targetPath: string;
  action: RestoreActionKind;
  note?: string;
}

export interface RestorePlan {
  sourceOs: Platform;
  targetOs: Platform;
  targetVersion: string;
  targetProfile: string;
  items: RestorePlanItem[];
  warnings: string[];
}

export interface RestoreRequest {
  backupSourcePath: string;
  selectedCategories: CategoryId[];
  excludedRelativePrefixes?: string[];
  targetVersion: string;
  targetProfileName: string;
  convertKys: boolean;
  mode: 'merge' | 'overwrite';
}

export interface RestoreProgress {
  phase: 'snapshot' | 'applying' | 'rollback' | 'done';
  current: number;
  total: number;
  currentFile?: string;
}

export interface RestoreResult {
  appliedCount: number;
  skippedCount: number;
  convertedCount: number;
  rollbackId: string;
  warnings: string[];
}

export interface RollbackRecord {
  id: string;
  createdAt: string;
  sourceSummary: string;
  targetVersion: string;
  targetProfile: string;
  backedUpFiles: Array<{ originalTargetPath: string; snapshotRelativePath: string }>;
  createdFiles: string[];
  totalBytes: number;
}
