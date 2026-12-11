import { describe, expect, it } from 'vitest';
import { classifyError, errorMessageOf } from '../src/renderer/utils/friendlyError';

describe('friendlyError', () => {
  it('classifica falha de integridade SHA-256', () => {
    expect(classifyError(new Error('Falha de integridade SHA-256 em: files/a.xml'))).toBe('integrity');
    expect(classifyError(new Error('Arquivo ausente no backup: files/a.xml'))).toBe('integrity');
  });

  it('classifica Zip Slip antes de qualquer outra regra', () => {
    expect(classifyError(new Error('Zip Slip detectado na entrada: ../../x (manifest.json)'))).toBe('zipSlip');
  });

  it('classifica arquivo que nao e um backup, inclusive com o prefixo do IPC do Electron', () => {
    expect(
      classifyError(new Error("Error invoking remote method 'mae:load-backup': Error: manifest.json não encontrado no backup."))
    ).toBe('notBackup');
    expect(classifyError(new Error('end of central directory record signature not found'))).toBe('notBackup');
  });

  it('usa a mensagem generica para o resto e para valores que nao sao Error', () => {
    expect(classifyError(new Error('EACCES: permission denied'))).toBe('generic');
    expect(classifyError(undefined)).toBe('generic');
    expect(errorMessageOf('texto')).toBe('texto');
    expect(errorMessageOf(42)).toBe('');
  });
});
