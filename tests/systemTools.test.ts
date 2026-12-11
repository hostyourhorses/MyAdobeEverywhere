import { describe, expect, it } from 'vitest';
import {
  checkRunningAdobeProcesses,
  CommandRunner,
  detectUpiaInstaller,
  enableCepPlayerDebugMode
} from '../src/core/systemTools';

describe('systemTools (ProcessGuard)', () => {
  it('detecta Premiere Pro e Media Encoder abertos no Windows', async () => {
    const mockRunner: CommandRunner = async () => ({
      stdout: '"Adobe Premiere Pro.exe","1234","Console","1","100,000 K"\n"explorer.exe","999","Console","1","20,000 K"'
    });

    const running = await checkRunningAdobeProcesses('win32', mockRunner);
    expect(running).toEqual([
      { name: 'Adobe Premiere Pro', processName: 'Adobe Premiere Pro.exe' }
    ]);
  });

  it('detecta Premiere Pro aberto no macOS via pgrep -x', async () => {
    const mockRunner: CommandRunner = async (_cmd, args) => {
      if (args[0] === '-x' && args[1] === 'Adobe Premiere Pro') return { stdout: '4521\n' };
      throw new Error('not found');
    };

    const running = await checkRunningAdobeProcesses('darwin', mockRunner);
    expect(running).toEqual([
      { name: 'Adobe Premiere Pro', processName: 'Adobe Premiere Pro' }
    ]);
  });

  it('detecta After Effects, Photoshop e Illustrator abertos no Windows e macOS', async () => {
    const winRunner: CommandRunner = async () => ({
      stdout: '"AfterFX.exe","101","Console","1","10 K"\n"Photoshop.exe","102","Console","1","10 K"\n"Illustrator.exe","103","Console","1","10 K"'
    });
    const winRunning = await checkRunningAdobeProcesses('win32', winRunner);
    expect(winRunning.map((p) => p.name)).toEqual([
      'Adobe After Effects',
      'Adobe Photoshop',
      'Adobe Illustrator'
    ]);

    const macRunner: CommandRunner = async (_cmd, args) => {
      if (args[0] === '-x' && (args[1] === 'After Effects' || args[1] === 'Adobe Photoshop')) {
        return { stdout: '888\n' };
      }
      throw new Error('not found');
    };
    const macRunning = await checkRunningAdobeProcesses('darwin', macRunner);
    expect(macRunning.map((p) => p.name)).toEqual(['Adobe After Effects', 'Adobe Photoshop']);
  });

  it('retorna lista vazia quando nenhum app Adobe esta rodando', async () => {
    const mockRunner: CommandRunner = async () => {
      throw new Error('not found');
    };

    const running = await checkRunningAdobeProcesses('darwin', mockRunner);
    expect(running).toEqual([]);
  });

  it('ativa PlayerDebugMode para CSXS.11 e CSXS.12 no Windows e macOS', async () => {
    const calls: Array<{ cmd: string; args: string[] }> = [];
    const mockRunner: CommandRunner = async (cmd, args) => {
      calls.push({ cmd, args });
      return { stdout: '' };
    };

    const winRes = await enableCepPlayerDebugMode('win32', mockRunner);
    expect(winRes.enabledVersions).toEqual(['CSXS.11', 'CSXS.12']);
    expect(calls[0].cmd).toBe('reg');

    calls.length = 0;
    const macRes = await enableCepPlayerDebugMode('darwin', mockRunner);
    expect(macRes.enabledVersions).toEqual(['CSXS.11', 'CSXS.12']);
    expect(calls.some((c) => c.cmd === 'defaults')).toBe(true);
    expect(calls.some((c) => c.cmd === 'killall')).toBe(true);
  });

  it('detecta UnifiedPluginInstallerAgent (UPIA) quando presente', () => {
    expect(detectUpiaInstaller('darwin', () => true).available).toBe(true);
    expect(detectUpiaInstaller('win32', () => false).available).toBe(false);
  });
});
