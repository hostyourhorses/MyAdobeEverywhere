import { describe, expect, it } from 'vitest';
import { formatBytes, formatDateTime, osName, prettySourceSummary } from '../src/renderer/utils/format';

describe('format', () => {
  it('formata tamanhos em bytes, KB, MB e GB', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2.0 KB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.0 MB');
    expect(formatBytes(-1)).toBe('0 B');
  });

  it('traduz nomes de sistema operacional', () => {
    expect(osName('win32')).toBe('Windows');
    expect(osName('darwin')).toBe('macOS');
    expect(osName('linux')).toBe('linux');
  });

  it('deixa o resumo de origem legivel', () => {
    expect(prettySourceSummary('win32 • 25.0 • Profile-Lucas')).toBe('Windows • 25.0 • Profile-Lucas');
    expect(prettySourceSummary('darwin • 26.0 • Profile-Mac')).toBe('macOS • 26.0 • Profile-Mac');
  });

  it('devolve o texto original quando a data e invalida', () => {
    expect(formatDateTime('nao-e-data', 'pt-BR')).toBe('nao-e-data');
    expect(formatDateTime('2026-12-11T19:32:00.000Z', 'pt-BR').length).toBeGreaterThan(0);
  });
});
