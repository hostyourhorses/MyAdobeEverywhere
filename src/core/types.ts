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
