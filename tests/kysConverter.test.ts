import { describe, expect, it } from 'vitest';
import { convertKysXml } from '../src/core/kysConverter';

const SAMPLE_WIN_KYS = `<?xml version="1.0" encoding="UTF-8"?>
<PremiereData Version="3">
  <shortcuts>
    <item>
      <commandname>cmd.save</commandname>
      <virtualkey>S</virtualkey>
      <modifier.ctrl>true</modifier.ctrl>
    </item>
    <item>
      <commandname>cmd.hide</commandname>
      <virtualkey>H</virtualkey>
      <modifier.ctrl>true</modifier.ctrl>
    </item>
  </shortcuts>
</PremiereData>`;

describe('kysConverter', () => {
  it('converte Ctrl para Cmd (modifier.meta) de Windows para macOS e detecta conflito Cmd+H', () => {
    const res = convertKysXml(SAMPLE_WIN_KYS, { sourceOs: 'win32', targetOs: 'darwin' });
    expect(res.convertedCount).toBe(2);
    expect(res.xml).toContain('<modifier.meta>true</modifier.meta>');
    expect(res.xml).not.toContain('<modifier.ctrl>true</modifier.ctrl>');
    expect(res.warnings).toContain('Possível conflito com atalho de sistema macOS: Cmd+H');
  });

  it('converte de volta Cmd para Ctrl (macOS para Windows)', () => {
    const mac = convertKysXml(SAMPLE_WIN_KYS, { sourceOs: 'win32', targetOs: 'darwin' });
    const backToWin = convertKysXml(mac.xml, { sourceOs: 'darwin', targetOs: 'win32' });
    expect(backToWin.convertedCount).toBe(2);
    expect(backToWin.xml).toContain('<modifier.ctrl>true</modifier.ctrl>');
    expect(backToWin.xml).not.toContain('<modifier.meta>true</modifier.meta>');
  });

  it('rejeita XML invalido', () => {
    expect(() =>
      convertKysXml('<PremiereData><broken></PremiereData>', { sourceOs: 'win32', targetOs: 'darwin' })
    ).toThrow(/inválido/i);
  });
});
