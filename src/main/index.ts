import fs from 'node:fs';
import path from 'node:path';
import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron';
import { listAdobeApps } from '../core/appRegistry';
import '../core/apps/premiereAdapter';
import '../core/apps/afterEffectsAdapter';
import '../core/apps/photoshopAdapter';
import '../core/apps/illustratorAdapter';
import { runBackup, runBatchBackup } from '../core/backupEngine';
import {
  buildRestorePlan,
  deleteRollback,
  executeRestore,
  getRollbacksTotalBytes,
  listRollbacks,
  loadAndValidateBackup,
  pruneOldRollbacks,
  rollbackRestore
} from '../core/restoreEngine';
import { createDefaultOsContext, scanAdobeApp, scanManualProfileFolder } from '../core/scanner';
import {
  checkRunningAdobeProcesses,
  detectUpiaInstaller,
  enableCepPlayerDebugMode
} from '../core/systemTools';
import {
  AdobeAppId,
  BackupRequest,
  BatchBackupRequest,
  LoadedBackup,
  OsContext,
  RestorePlan,
  RestoreRequest
} from '../core/types';

function createElectronOsContext(): OsContext {
  const base = createDefaultOsContext();
  let documentsDir: string | undefined;
  let appDataDir: string | undefined;
  let homeDir = base.homeDir;
  try {
    documentsDir = app.getPath('documents');
    appDataDir = app.getPath('appData');
    if (!homeDir) homeDir = app.getPath('home');
  } catch {
    // Fallback para createDefaultOsContext fora do ciclo Electron
  }
  return {
    ...base,
    homeDir,
    documentsDir,
    env: appDataDir && !base.env.APPDATA ? { ...base.env, APPDATA: appDataDir } : base.env
  };
}

interface MaeSettings {
  maxRollbacks: number;
}

function getSettingsPath(): string {
  return path.join(app.getPath('userData'), 'mae-settings.json');
}

function readSettings(): MaeSettings {
  try {
    const raw = fs.readFileSync(getSettingsPath(), 'utf-8');
    const parsed = JSON.parse(raw) as Partial<MaeSettings>;
    return { maxRollbacks: typeof parsed.maxRollbacks === 'number' ? parsed.maxRollbacks : 0 };
  } catch {
    return { maxRollbacks: 0 };
  }
}

function writeSettings(settings: MaeSettings): void {
  fs.mkdirSync(path.dirname(getSettingsPath()), { recursive: true });
  fs.writeFileSync(getSettingsPath(), JSON.stringify(settings, null, 2), 'utf-8');
}

let mainWindow: BrowserWindow | null = null;
let pendingBackupFile: string | null = null;

function extractMaebackupArg(argv: string[]): string | null {
  for (const arg of argv) {
    if (arg.toLowerCase().endsWith('.maebackup') && fs.existsSync(arg)) {
      return arg;
    }
  }
  return null;
}

function dispatchOpenBackupFile(filePath: string): void {
  pendingBackupFile = filePath;
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
    mainWindow.webContents.send('mae:open-backup-file', filePath);
  }
}

function createWindow(): BrowserWindow {
  const mainWindow = new BrowserWindow({
    width: 1120,
    height: 760,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: '#1E1E1E',
    title: 'My Adobe Everywhere',
    icon: path.join(__dirname, '../../build/icon.png'),
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  if (process.env.ELECTRON_RENDERER_URL) {
    void mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL);
  } else {
    void mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  return mainWindow;
}

function registerIpcHandlers(): void {
  ipcMain.handle('mae:list-apps', () => {
    return listAdobeApps();
  });

  ipcMain.handle(
    'mae:scan-app',
    (_event, args: { appId: AdobeAppId; version?: string; profileName?: string }) => {
      return scanAdobeApp(args.appId, createElectronOsContext(), args.version, args.profileName);
    }
  );

  ipcMain.handle('mae:select-manual-folder', async (_event, args: { appId: AdobeAppId }) => {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory'],
      title: 'Selecionar pasta de perfil ou instalacao Adobe'
    });
    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }
    return scanManualProfileFolder(args.appId, result.filePaths[0], createElectronOsContext());
  });

  ipcMain.handle('mae:select-backup-destination', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory', 'createDirectory'],
      title: 'Escolher pasta de destino do backup'
    });
    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }
    return result.filePaths[0];
  });

  ipcMain.handle('mae:run-backup', async (event, request: BackupRequest) => {
    return runBackup(request, (progress) => {
      event.sender.send('mae:backup-progress', progress);
    });
  });

  ipcMain.handle('mae:run-batch-backup', async (event, request: BatchBackupRequest) => {
    return runBatchBackup(request, (progress) => {
      event.sender.send('mae:backup-progress', progress);
    });
  });

  ipcMain.handle('mae:check-running-processes', async () => {
    return checkRunningAdobeProcesses();
  });

  ipcMain.handle('mae:select-backup-source', async (_event, kind: 'file' | 'folder') => {
    const result = await dialog.showOpenDialog({
      properties: kind === 'file' ? ['openFile'] : ['openDirectory'],
      filters: kind === 'file' ? [{ name: 'MyAdobeEverywhere Backup', extensions: ['maebackup'] }] : undefined,
      title: kind === 'file' ? 'Selecionar arquivo .maebackup' : 'Selecionar pasta de backup'
    });
    if (result.canceled || result.filePaths.length === 0) return null;
    return result.filePaths[0];
  });

  ipcMain.handle('mae:load-backup', async (_event, sourcePath: string) => {
    return loadAndValidateBackup(sourcePath);
  });

  ipcMain.handle(
    'mae:build-restore-plan',
    (_event, args: { loaded: LoadedBackup; request: RestoreRequest }) => {
      return buildRestorePlan(args.loaded, args.request, createElectronOsContext());
    }
  );

  ipcMain.handle(
    'mae:execute-restore',
    (event, args: { loaded: LoadedBackup; plan: RestorePlan }) => {
      const rollbacksDir = path.join(app.getPath('userData'), 'rollbacks');
      const result = executeRestore(args.loaded, args.plan, rollbacksDir, (progress) => {
        event.sender.send('mae:restore-progress', progress);
      });
      pruneOldRollbacks(rollbacksDir, readSettings().maxRollbacks);
      return result;
    }
  );

  ipcMain.handle('mae:list-rollbacks', () => {
    const rollbacksDir = path.join(app.getPath('userData'), 'rollbacks');
    return listRollbacks(rollbacksDir);
  });

  ipcMain.handle('mae:get-rollbacks-meta', () => {
    const rollbacksDir = path.join(app.getPath('userData'), 'rollbacks');
    return {
      totalBytes: getRollbacksTotalBytes(rollbacksDir),
      maxRollbacks: readSettings().maxRollbacks
    };
  });

  ipcMain.handle('mae:set-rollback-retention', (_event, maxRollbacks: number) => {
    const rollbacksDir = path.join(app.getPath('userData'), 'rollbacks');
    const normalized = Number.isFinite(maxRollbacks) && maxRollbacks > 0 ? Math.floor(maxRollbacks) : 0;
    writeSettings({ maxRollbacks: normalized });
    pruneOldRollbacks(rollbacksDir, normalized);
    return {
      totalBytes: getRollbacksTotalBytes(rollbacksDir),
      maxRollbacks: normalized
    };
  });

  ipcMain.handle('mae:rollback-restore', (event, rollbackId: string) => {
    const rollbacksDir = path.join(app.getPath('userData'), 'rollbacks');
    rollbackRestore(rollbacksDir, rollbackId, (progress) => {
      event.sender.send('mae:rollback-progress', progress);
    });
  });

  ipcMain.handle('mae:consume-pending-backup-file', () => {
    const file = pendingBackupFile;
    pendingBackupFile = null;
    return file;
  });

  ipcMain.handle('mae:delete-rollback', (_event, rollbackId: string) => {
    const rollbacksDir = path.join(app.getPath('userData'), 'rollbacks');
    deleteRollback(rollbacksDir, rollbackId);
  });

  ipcMain.handle('mae:enable-player-debug-mode', async () => {
    return enableCepPlayerDebugMode();
  });

  ipcMain.handle('mae:detect-upia', () => {
    return detectUpiaInstaller();
  });

  ipcMain.handle('mae:save-text-file', async (_event, args: { defaultName: string; content: string }) => {
    const res = await dialog.showSaveDialog({
      defaultPath: args.defaultName,
      filters: [{ name: 'Markdown', extensions: ['md', 'txt'] }]
    });
    if (res.canceled || !res.filePath) return null;
    fs.writeFileSync(res.filePath, args.content, 'utf-8');
    return res.filePath;
  });

  ipcMain.handle('mae:open-path', async (_event, targetPath: string) => {
    await shell.openPath(targetPath);
  });

  ipcMain.handle('mae:open-external', async (_event, url: string) => {
    if (typeof url === 'string' && url.startsWith('https://')) {
      await shell.openExternal(url);
    }
  });
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();

if (!gotSingleInstanceLock) {
  app.quit();
} else {
  const initialArgFile = extractMaebackupArg(process.argv);
  if (initialArgFile) {
    pendingBackupFile = initialArgFile;
  }

  app.on('second-instance', (_event, argv) => {
    const file = extractMaebackupArg(argv);
    if (file) {
      dispatchOpenBackupFile(file);
    } else if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.on('open-file', (event, filePath) => {
    event.preventDefault();
    if (filePath.toLowerCase().endsWith('.maebackup') && fs.existsSync(filePath)) {
      dispatchOpenBackupFile(filePath);
    }
  });

  void app.whenReady().then(() => {
    const dockIconPath = path.join(__dirname, '../../build/icon.png');
    if (process.platform === 'darwin' && app.dock && fs.existsSync(dockIconPath)) {
      app.dock.setIcon(dockIconPath);
    }
    registerIpcHandlers();
    mainWindow = createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        mainWindow = createWindow();
      }
    });
  });
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
