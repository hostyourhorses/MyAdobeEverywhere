import { execFile } from 'node:child_process';
import fs from 'node:fs';
import { promisify } from 'node:util';
import { Platform } from './types';

const execFileAsync = promisify(execFile);

export type CommandRunner = (cmd: string, args: string[]) => Promise<{ stdout: string }>;

export interface RunningAdobeProcess {
  name: string;
  processName: string;
}

const defaultRunner: CommandRunner = async (cmd, args) => {
  const { stdout } = await execFileAsync(cmd, args);
  return { stdout };
};

export async function checkRunningAdobeProcesses(
  platform: Platform = process.platform === 'win32' ? 'win32' : 'darwin',
  runner: CommandRunner = defaultRunner
): Promise<RunningAdobeProcess[]> {
  const running: RunningAdobeProcess[] = [];

  if (platform === 'win32') {
    const targets = [
      { name: 'Adobe Premiere Pro', processName: 'Adobe Premiere Pro.exe' },
      { name: 'Adobe Media Encoder', processName: 'Adobe Media Encoder.exe' },
      { name: 'Adobe After Effects', processName: 'AfterFX.exe' },
      { name: 'Adobe Photoshop', processName: 'Photoshop.exe' },
      { name: 'Adobe Illustrator', processName: 'Illustrator.exe' }
    ];
    try {
      const { stdout } = await runner('tasklist', ['/FO', 'CSV', '/NH']);
      const lower = stdout.toLowerCase();
      for (const t of targets) {
        if (lower.includes(t.processName.toLowerCase())) {
          running.push(t);
        }
      }
    } catch {
      return [];
    }
    return running;
  }

  // macOS: pgrep -x evita falsos positivos por argumentos de linha de comando
  const macTargets = [
    { name: 'Adobe Premiere Pro', processName: 'Adobe Premiere Pro' },
    { name: 'Adobe Media Encoder', processName: 'Adobe Media Encoder' },
    { name: 'Adobe After Effects', processName: 'After Effects' },
    { name: 'Adobe Photoshop', processName: 'Adobe Photoshop' },
    { name: 'Adobe Illustrator', processName: 'Adobe Illustrator' }
  ];

  for (const t of macTargets) {
    try {
      const { stdout } = await runner('pgrep', ['-x', t.processName]);
      if (stdout.trim().length > 0) {
        running.push(t);
      }
    } catch {
      // pgrep retorna exit code 1 quando nao encontra processo
    }
  }

  return running;
}

export async function enableCepPlayerDebugMode(
  platform: Platform = process.platform === 'win32' ? 'win32' : 'darwin',
  runner: CommandRunner = defaultRunner
): Promise<{ enabledVersions: string[] }> {
  const csxsVersions = ['CSXS.11', 'CSXS.12'];
  const enabledVersions: string[] = [];

  if (platform === 'win32') {
    for (const ver of csxsVersions) {
      await runner('reg', [
        'add',
        `HKCU\\Software\\Adobe\\${ver}`,
        '/v',
        'PlayerDebugMode',
        '/t',
        'REG_SZ',
        '/d',
        '1',
        '/f'
      ]);
      enabledVersions.push(ver);
    }
    return { enabledVersions };
  }

  for (const ver of csxsVersions) {
    await runner('defaults', ['write', `com.adobe.${ver}`, 'PlayerDebugMode', '1']);
    enabledVersions.push(ver);
  }
  try {
    await runner('killall', ['cfprefsd']);
  } catch {
    // cfprefsd pode nao estar ativo em ambientes headless
  }

  return { enabledVersions };
}

export function detectUpiaInstaller(
  platform: Platform = process.platform === 'win32' ? 'win32' : 'darwin',
  existsSyncFn: (p: string) => boolean = fs.existsSync
): { available: boolean; path?: string } {
  const candidates =
    platform === 'win32'
      ? [
          'C:\\Program Files\\Common Files\\Adobe\\Adobe Desktop Common\\RemoteComponents\\UPI\\UnifiedPluginInstallerAgent\\UnifiedPluginInstallerAgent.exe'
        ]
      : [
          '/Library/Application Support/Adobe/Adobe Desktop Common/RemoteComponents/UPI/UnifiedPluginInstallerAgent/UnifiedPluginInstallerAgent.app'
        ];

  for (const candidate of candidates) {
    if (existsSyncFn(candidate)) {
      return { available: true, path: candidate };
    }
  }
  return { available: false };
}
