import { contextBridge, ipcRenderer } from 'electron';
import { AdobeAppId, AdobeAppInfo, ScanSummary } from '../core/types';

export interface MaeApi {
  listApps: () => Promise<AdobeAppInfo[]>;
  scanApp: (appId: AdobeAppId, version?: string, profileName?: string) => Promise<ScanSummary>;
  selectManualFolder: (appId: AdobeAppId) => Promise<ScanSummary | null>;
  openPath: (targetPath: string) => Promise<void>;
}

const maeApi: MaeApi = {
  listApps: () => ipcRenderer.invoke('mae:list-apps'),
  scanApp: (appId, version, profileName) =>
    ipcRenderer.invoke('mae:scan-app', { appId, version, profileName }),
  selectManualFolder: (appId) => ipcRenderer.invoke('mae:select-manual-folder', { appId }),
  openPath: (targetPath) => ipcRenderer.invoke('mae:open-path', targetPath)
};

contextBridge.exposeInMainWorld('maeApi', maeApi);
