import { describe, expect, it } from 'vitest';
import { checkRunningAdobeProcesses, CommandRunner } from '../src/core/systemTools';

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

  it('detecta Premiere Pro aberto no macOS via pgrep', async () => {
    const mockRunner: CommandRunner = async (_cmd, args) => {
      if (args[1] === 'Adobe Premiere Pro') return { stdout: '4521\n' };
      throw new Error('not found');
    };

    const running = await checkRunningAdobeProcesses('darwin', mockRunner);
    expect(running).toEqual([
      { name: 'Adobe Premiere Pro', processName: 'Adobe Premiere Pro' }
    ]);
  });

  it('retorna lista vazia quando nenhum app Adobe esta rodando', async () => {
    const mockRunner: CommandRunner = async () => {
      throw new Error('not found');
    };

    const running = await checkRunningAdobeProcesses('darwin', mockRunner);
    expect(running).toEqual([]);
  });
});
