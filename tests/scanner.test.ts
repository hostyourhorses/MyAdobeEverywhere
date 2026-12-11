import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { scanAdobeApp, scanCepExtensionsDir, scanManualProfileFolder } from '../src/core/scanner';
import { OsContext } from '../src/core/types';

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mae-scanner-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('scanner', () => {
  it('descobre versoes >= 24, ignora versoes antigas e filtra arquivos lixo do OS', () => {
    const home = makeTempDir();
    const premiereRoot = path.join(home, 'Documents', 'Adobe', 'Premiere Pro');

    // Versao antiga (deve ser ignorada)
    fs.mkdirSync(path.join(premiereRoot, '23.0', 'Profile-Lucas'), { recursive: true });

    // Versao 25.0 valida
    const profile25 = path.join(premiereRoot, '25.0', 'Profile-Lucas');
    fs.mkdirSync(path.join(profile25, 'Layouts'), { recursive: true });
    fs.mkdirSync(path.join(profile25, 'Mac'), { recursive: true });
    fs.writeFileSync(path.join(profile25, 'Layouts', 'Edicao.xml'), '<layout />');
    fs.writeFileSync(path.join(profile25, 'Layouts', '.DS_Store'), 'junk');
    fs.writeFileSync(path.join(profile25, 'Mac', 'MeuAtalho.kys'), '<kys />');
    fs.writeFileSync(path.join(profile25, 'Mac', 'Thumbs.db'), 'junk');

    const ctx: OsContext = { platform: 'darwin', homeDir: home, env: {} };
    const summary = scanAdobeApp('premiere', ctx);

    expect(summary.installations.map((i) => i.version)).toEqual(['25.0']);
    expect(summary.activeProfile?.name).toBe('Profile-Lucas');

    const workspaces = summary.categories.find((c) => c.categoryId === 'workspaces')!;
    expect(workspaces.fileCount).toBe(1);
    expect(workspaces.totalBytes).toBe(Buffer.byteLength('<layout />'));

    const shortcuts = summary.categories.find((c) => c.categoryId === 'shortcuts')!;
    expect(shortcuts.fileCount).toBe(1);
  });

  it('lê CSXS/manifest.xml e detecta binarios nativos em extensoes CEP', () => {
    const home = makeTempDir();
    const cepRoot = path.join(home, 'cep-extensions');
    const extA = path.join(cepRoot, 'com.lucas.helper');
    fs.mkdirSync(path.join(extA, 'CSXS'), { recursive: true });
    fs.mkdirSync(path.join(extA, 'bin'), { recursive: true });

    fs.writeFileSync(
      path.join(extA, 'CSXS', 'manifest.xml'),
      `<?xml version="1.0" encoding="UTF-8"?>
<ExtensionManifest Version="7.0" ExtensionBundleId="com.lucas.helper" ExtensionBundleVersion="1.4.2" ExtensionBundleName="Lucas Helper">
</ExtensionManifest>`
    );
    fs.writeFileSync(path.join(extA, 'bin', 'worker.dll'), 'binary');
    fs.writeFileSync(path.join(extA, 'index.html'), '<html></html>');

    const exts = scanCepExtensionsDir(cepRoot, 'user');
    expect(exts).toHaveLength(1);
    expect(exts[0]).toMatchObject({
      id: 'com.lucas.helper',
      name: 'Lucas Helper',
      version: '1.4.2',
      scope: 'user',
      nativeBinaries: ['bin/worker.dll']
    });
  });

  it('suporta selecao de pasta manual quando nenhuma instalacao padrao existe', () => {
    const home = makeTempDir();
    const customProfile = path.join(home, 'BackupManual', '26.0', 'Profile-Editor');
    fs.mkdirSync(path.join(customProfile, 'Layouts'), { recursive: true });
    fs.writeFileSync(path.join(customProfile, 'Layouts', 'Cor.xml'), '<cor />');

    const ctx: OsContext = { platform: 'darwin', homeDir: home, env: {} };
    const summary = scanManualProfileFolder('premiere', customProfile, ctx);

    expect(summary.isManualFolder).toBe(true);
    expect(summary.activeVersion).toBe('26.0');
    expect(summary.activeProfile?.name).toBe('Profile-Editor');
    const workspaces = summary.categories.find((c) => c.categoryId === 'workspaces')!;
    expect(workspaces.fileCount).toBe(1);
  });
});
