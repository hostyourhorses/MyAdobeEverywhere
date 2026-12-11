import { describe, expect, it } from 'vitest';
import { extractLabelPrefs, injectLabelPrefs } from '../src/core/prefsExtractor';

const WIN_PREFS = `<?xml version="1.0" encoding="UTF-8"?>
<PremiereData Version="3">
  <Properties Version="1">
    <BE.Prefs.ScratchDisk>C:\\MediaCache\\Scratch</BE.Prefs.ScratchDisk>
    <BE.Prefs.LabelColors.0>4294967295</BE.Prefs.LabelColors.0>
    <BE.Prefs.LabelNames.0>A-Cam</BE.Prefs.LabelNames.0>
  </Properties>
</PremiereData>`;

const MAC_PREFS = `<?xml version="1.0" encoding="UTF-8"?>
<PremiereData Version="3">
  <Properties Version="1">
    <BE.Prefs.ScratchDisk>/Users/Lucas/Movies/Scratch</BE.Prefs.ScratchDisk>
    <BE.Prefs.LabelColors.0>1111111</BE.Prefs.LabelColors.0>
  </Properties>
</PremiereData>`;

describe('prefsExtractor', () => {
  it('extrai apenas BE.Prefs.LabelColors.* e BE.Prefs.LabelNames.* sem scratch disk', () => {
    const extracted = extractLabelPrefs(WIN_PREFS);
    expect(extracted.entries).toEqual({
      'BE.Prefs.LabelColors.0': '4294967295',
      'BE.Prefs.LabelNames.0': 'A-Cam'
    });
    expect(extracted.entries['BE.Prefs.ScratchDisk']).toBeUndefined();
  });

  it('injeta labels no destino preservando caminhos de scratch disk do macOS', () => {
    const extracted = extractLabelPrefs(WIN_PREFS);
    const result = injectLabelPrefs(MAC_PREFS, extracted);

    expect(result).toContain('<BE.Prefs.ScratchDisk>/Users/Lucas/Movies/Scratch</BE.Prefs.ScratchDisk>');
    expect(result).toContain('<BE.Prefs.LabelColors.0>4294967295</BE.Prefs.LabelColors.0>');
    expect(result).toContain('<BE.Prefs.LabelNames.0>A-Cam</BE.Prefs.LabelNames.0>');
    expect(result).not.toContain('C:\\MediaCache\\Scratch');
  });
});
