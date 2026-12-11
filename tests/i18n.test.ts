import { describe, expect, it } from 'vitest';
import { enUS } from '../src/renderer/i18n/en-US';
import { ptBR } from '../src/renderer/i18n/pt-BR';

type Leaf = string | ((...args: never[]) => string);

function flatten(obj: unknown, prefix = ''): Record<string, Leaf> {
  const out: Record<string, Leaf> = {};
  for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string' || typeof value === 'function') {
      out[path] = value as Leaf;
    } else if (value && typeof value === 'object') {
      Object.assign(out, flatten(value, path));
    }
  }
  return out;
}

describe('i18n', () => {
  const pt = flatten(ptBR);
  const en = flatten(enUS);

  it('pt-BR e en-US tem exatamente as mesmas chaves', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(pt).sort());
  });

  it('nenhum texto fica vazio e as funcoes de texto tem a mesma quantidade de argumentos', () => {
    for (const [key, value] of Object.entries(pt)) {
      const other = en[key];
      if (typeof value === 'string') {
        expect(value.trim().length, `pt-BR vazio em ${key}`).toBeGreaterThan(0);
        expect((other as string).trim().length, `en-US vazio em ${key}`).toBeGreaterThan(0);
      } else {
        expect((other as (...a: never[]) => string).length, `argumentos diferentes em ${key}`).toBe(value.length);
      }
    }
  });

  it('textos com interpolacao devolvem frases completas nos dois idiomas', () => {
    expect(ptBR.common.files(1)).toBe('1 arquivo');
    expect(ptBR.common.files(3)).toBe('3 arquivos');
    expect(enUS.common.files(1)).toBe('1 file');
    expect(enUS.common.files(3)).toBe('3 files');
    expect(ptBR.history.entryTitle('11/12/2026')).toContain('11/12/2026');
  });
});
