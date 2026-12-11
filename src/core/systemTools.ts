import { execFile } from 'node:child_process';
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
      { name: 'Adobe Media Encoder', processName: 'Adobe Media Encoder.exe' }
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

  // macOS: pgrep -if
  const macTargets = [
    { name: 'Adobe Premiere Pro', processName: 'Adobe Premiere Pro' },
    { name: 'Adobe Media Encoder', processName: 'Adobe Media Encoder' }
  ];

  for (const t of macTargets) {
    try {
      const { stdout } = await runner('pgrep', ['-if', t.processName]);
      if (stdout.trim().length > 0) {
        running.push(t);
      }
    } catch {
      // pgrep retorna exit code 1 quando nao encontra processo
    }
  }

  return running;
}
