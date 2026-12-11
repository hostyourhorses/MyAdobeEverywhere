import { contextBridge, ipcRenderer } from 'electron';
import { RunningAdobeProcess } from '../core/systemTools';
import { AdobeAppId, AdobeAppInfo, BackupProgress, BackupRequest, BackupResult, ScanSummary } from '../core/types';

export interface MaeApi {
  listApps: () => Promise<AdobeAppInfo[]>;
  scanApp: (appId: AdobeAppId, version?: string, profileName?: string) => Promise<ScanSummary>;
  selectManualFolder: (appId: AdobeAppId) => Promise<ScanSummary | null>;
  selectBackupDestination: () => Promise<string | null>;
  runBackup: (request: BackupRequest) => Promise<BackupResult>;
  onBackupProgress: (listener: (progress: BackupProgress) => void) => () => void;
  checkRunningProcesses: () => Promise<RunningAdobeProcess[]>;
  openPath: (targetPath: string) => Promise<void>;
}

const maeApi: MaeApi = {
  listApps: () => ipcRenderer.invoke('mae:list-apps'),
  scanApp: (appId, version, profileName) =>
    ipcRenderer.invoke('mae:scan-app', { appId, version, profileName }),
  selectManualFolder: (appId) => ipcRenderer.invoke('mae:select-manual-folder', { appId }),
  selectBackupDestination: () => ipcRenderer.invoke('mae:select-backup-destination'),
  runBackup: (request) => ipcRenderer.invoke('mae:run-backup', request),
  onBackupProgress: (listener) => {
    const handler = (_event: Electron.IpcRendererEvent, progress: BackupProgress) => listener(progress);
    ipcRenderer.on('mae:backup-progress', handler);
    return () => ipcRenderer.removeListener('mae:backup-progress', handler);
  },
  checkRunningProcesses: () => ipcRenderer.invoke('mae:check-running-processes'),
  openPath: (targetPath) => ipcRenderer.invoke('mae:open-path', targetPath)
};

contextBridge.exposeInMainWorld('maeApi', maeApi);
