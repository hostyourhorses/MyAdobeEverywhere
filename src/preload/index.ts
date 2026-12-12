import { contextBridge, ipcRenderer } from 'electron';
import { RunningAdobeProcess } from '../core/systemTools';
import {
  AdobeAppId,
  AdobeAppInfo,
  BackupProgress,
  BackupRequest,
  BackupResult,
  BatchBackupRequest,
  BatchBackupResult,
  LoadedBackup,
  RestorePlan,
  RestoreProgress,
  RestoreRequest,
  RestoreResult,
  RollbackRecord,
  ScanSummary
} from '../core/types';

export interface MaeApi {
  listApps: () => Promise<AdobeAppInfo[]>;
  scanApp: (appId: AdobeAppId, version?: string, profileName?: string) => Promise<ScanSummary>;
  selectManualFolder: (appId: AdobeAppId) => Promise<ScanSummary | null>;
  selectBackupDestination: () => Promise<string | null>;
  runBackup: (request: BackupRequest) => Promise<BackupResult>;
  runBatchBackup: (request: BatchBackupRequest) => Promise<BatchBackupResult>;
  onBackupProgress: (listener: (progress: BackupProgress) => void) => () => void;
  checkRunningProcesses: () => Promise<RunningAdobeProcess[]>;
  selectBackupSource: (kind: 'file' | 'folder') => Promise<string | null>;
  loadBackup: (sourcePath: string) => Promise<LoadedBackup>;
  buildRestorePlan: (loaded: LoadedBackup, request: RestoreRequest) => Promise<RestorePlan>;
  executeRestore: (loaded: LoadedBackup, plan: RestorePlan) => Promise<RestoreResult>;
  onRestoreProgress: (listener: (progress: RestoreProgress) => void) => () => void;
  listRollbacks: () => Promise<RollbackRecord[]>;
  getRollbacksMeta: () => Promise<{ totalBytes: number; maxRollbacks: number }>;
  setRollbackRetention: (maxRollbacks: number) => Promise<{ totalBytes: number; maxRollbacks: number }>;
  rollbackRestore: (rollbackId: string) => Promise<void>;
  onRollbackProgress: (listener: (progress: RestoreProgress) => void) => () => void;
  consumePendingBackupFile: () => Promise<string | null>;
  onOpenBackupFile: (listener: (filePath: string) => void) => () => void;
  deleteRollback: (rollbackId: string) => Promise<void>;
  enablePlayerDebugMode: () => Promise<{ enabledVersions: string[] }>;
  detectUpia: () => Promise<{ available: boolean; path?: string }>;
  saveTextFile: (defaultName: string, content: string) => Promise<string | null>;
  openPath: (targetPath: string) => Promise<void>;
  openExternal: (url: string) => Promise<void>;
}

const maeApi: MaeApi = {
  listApps: () => ipcRenderer.invoke('mae:list-apps'),
  scanApp: (appId, version, profileName) =>
    ipcRenderer.invoke('mae:scan-app', { appId, version, profileName }),
  selectManualFolder: (appId) => ipcRenderer.invoke('mae:select-manual-folder', { appId }),
  selectBackupDestination: () => ipcRenderer.invoke('mae:select-backup-destination'),
  runBackup: (request) => ipcRenderer.invoke('mae:run-backup', request),
  runBatchBackup: (request) => ipcRenderer.invoke('mae:run-batch-backup', request),
  onBackupProgress: (listener) => {
    const handler = (_event: Electron.IpcRendererEvent, progress: BackupProgress) => listener(progress);
    ipcRenderer.on('mae:backup-progress', handler);
    return () => ipcRenderer.removeListener('mae:backup-progress', handler);
  },
  checkRunningProcesses: () => ipcRenderer.invoke('mae:check-running-processes'),
  selectBackupSource: (kind) => ipcRenderer.invoke('mae:select-backup-source', kind),
  loadBackup: (sourcePath) => ipcRenderer.invoke('mae:load-backup', sourcePath),
  buildRestorePlan: (loaded, request) => ipcRenderer.invoke('mae:build-restore-plan', { loaded, request }),
  executeRestore: (loaded, plan) => ipcRenderer.invoke('mae:execute-restore', { loaded, plan }),
  onRestoreProgress: (listener) => {
    const handler = (_event: Electron.IpcRendererEvent, progress: RestoreProgress) => listener(progress);
    ipcRenderer.on('mae:restore-progress', handler);
    return () => ipcRenderer.removeListener('mae:restore-progress', handler);
  },
  listRollbacks: () => ipcRenderer.invoke('mae:list-rollbacks'),
  getRollbacksMeta: () => ipcRenderer.invoke('mae:get-rollbacks-meta'),
  setRollbackRetention: (maxRollbacks) => ipcRenderer.invoke('mae:set-rollback-retention', maxRollbacks),
  rollbackRestore: (rollbackId) => ipcRenderer.invoke('mae:rollback-restore', rollbackId),
  onRollbackProgress: (listener) => {
    const handler = (_event: Electron.IpcRendererEvent, progress: RestoreProgress) => listener(progress);
    ipcRenderer.on('mae:rollback-progress', handler);
    return () => ipcRenderer.removeListener('mae:rollback-progress', handler);
  },
  consumePendingBackupFile: () => ipcRenderer.invoke('mae:consume-pending-backup-file'),
  onOpenBackupFile: (listener) => {
    const handler = (_event: Electron.IpcRendererEvent, filePath: string) => listener(filePath);
    ipcRenderer.on('mae:open-backup-file', handler);
    return () => ipcRenderer.removeListener('mae:open-backup-file', handler);
  },
  deleteRollback: (rollbackId) => ipcRenderer.invoke('mae:delete-rollback', rollbackId),
  enablePlayerDebugMode: () => ipcRenderer.invoke('mae:enable-player-debug-mode'),
  detectUpia: () => ipcRenderer.invoke('mae:detect-upia'),
  saveTextFile: (defaultName, content) =>
    ipcRenderer.invoke('mae:save-text-file', { defaultName, content }),
  openPath: (targetPath) => ipcRenderer.invoke('mae:open-path', targetPath),
  openExternal: (url) => ipcRenderer.invoke('mae:open-external', url)
};

contextBridge.exposeInMainWorld('maeApi', maeApi);
