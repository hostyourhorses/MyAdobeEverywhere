import { AdobeAppId, BackupManifest, CategoryId, NativeInventoryItem } from './types';

const APP_NAMES: Record<AdobeAppId, string> = {
  premiere: 'Adobe Premiere Pro',
  'after-effects': 'Adobe After Effects',
  photoshop: 'Adobe Photoshop',
  illustrator: 'Adobe Illustrator'
};

const CATEGORY_LABELS: Record<CategoryId, string> = {
  workspaces: 'Workspaces',
  shortcuts: 'Atalhos de teclado',
  'effect-presets': 'Presets de efeitos',
  'sequence-presets': 'Presets de sequência',
  'export-presets': 'Presets de exportação',
  mogrts: 'Templates de motion graphics (.mogrt)',
  luts: 'LUTs de cor',
  'labels-prefs': 'Cores e nomes de labels',
  'cep-extensions': 'Extensões e painéis (CEP)',
  'uxp-plugins': 'Extensões UXP',
  'native-plugins': 'Plugins nativos',
  'user-fonts': 'Fontes instaladas pelo usuário'
};

const NATIVE_KIND_LABELS: Record<NativeInventoryItem['kind'], string> = {
  mediacore: 'MediaCore',
  vst3: 'VST3',
  au: 'Audio Unit (AU)',
  uxp: 'UXP / Creative Cloud'
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let val = bytes / 1024;
  let unitIndex = 0;
  while (val >= 1024 && unitIndex < units.length - 1) {
    val /= 1024;
    unitIndex++;
  }
  return `${val.toFixed(1)} ${units[unitIndex]}`;
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short'
  });
}

function formatPlatform(platform: BackupManifest['sourceOs']): string {
  if (platform === 'darwin') return 'macOS';
  if (platform === 'win32') return 'Windows';
  return platform;
}

function cleanRelativeItemName(relativePath: string): string {
  // Remove prefixo interno: files/<category>/<idx>_<rootFolder>/
  const parts = relativePath.split('/');
  if (parts.length > 3 && parts[0] === 'files') {
    return parts.slice(3).join('/');
  }
  return parts[parts.length - 1] || relativePath;
}

export function buildReportHtml(manifest: BackupManifest): string {
  const appName = APP_NAMES[manifest.appId] || manifest.appId;
  const totalBytes = manifest.files.reduce((acc, f) => acc + f.size, 0);

  const nativePlugins = manifest.nativeInventory.filter((i) => i.kind !== 'uxp');
  const uxpPlugins = manifest.nativeInventory.filter((i) => i.kind === 'uxp');
  const cepWithBinaries = manifest.cepAlerts.filter((e) => e.nativeBinaries.length > 0);
  const manualInstallCount = nativePlugins.length + uxpPlugins.length + cepWithBinaries.length;

  // Agrupa arquivos copiados por categoria
  const grouped = new Map<CategoryId, BackupManifest['files']>();
  for (const file of manifest.files) {
    const list = grouped.get(file.category) || [];
    list.push(file);
    grouped.set(file.category, list);
  }

  const categorySections = Array.from(grouped.entries())
    .map(([categoryId, files]) => {
      const catLabel = CATEGORY_LABELS[categoryId] || categoryId;
      const catBytes = files.reduce((acc, f) => acc + f.size, 0);

      // Para CEP, exibe a lista limpa das extensões em vez de milhares de arquivos internos
      if (categoryId === 'cep-extensions' && manifest.cepAlerts.length > 0) {
        const extRows = manifest.cepAlerts
          .map((ext) => {
            const hasBins = ext.nativeBinaries.length > 0;
            const badge = hasBins
              ? `<span class="badge badge-warn">Possui binários nativos</span>`
              : `<span class="badge badge-ok">Copiada</span>`;
            const version = ext.version ? ` <span class="muted">v${escapeHtml(ext.version)}</span>` : '';
            return `<li>
              <div class="item-main">
                <strong>${escapeHtml(ext.name)}</strong>${version}
                <div class="muted mono">${escapeHtml(ext.id)}</div>
              </div>
              ${badge}
            </li>`;
          })
          .join('\n');

        return `<section class="card">
          <div class="card-header">
            <h3>${escapeHtml(catLabel)}</h3>
            <span class="meta">${manifest.cepAlerts.length} extensão(ões) • ${files.length} arquivos • ${formatBytes(catBytes)}</span>
          </div>
          <ul class="item-list">${extRows}</ul>
        </section>`;
      }

      const sortedFiles = [...files].sort((a, b) =>
        cleanRelativeItemName(a.relativePath).localeCompare(cleanRelativeItemName(b.relativePath))
      );

      const renderFileItem = (f: BackupManifest['files'][number]) => {
        const label = cleanRelativeItemName(f.relativePath);
        return `<li>
          <span class="item-name">${escapeHtml(label)}</span>
          <span class="muted tabular">${formatBytes(f.size)}</span>
        </li>`;
      };

      const PREVIEW_LIMIT = 40;
      const visibleItems = sortedFiles.slice(0, PREVIEW_LIMIT).map(renderFileItem).join('\n');
      const hiddenCount = sortedFiles.length - PREVIEW_LIMIT;
      const hiddenBlock =
        hiddenCount > 0
          ? `<details class="more-items">
              <summary>Mostrar mais ${hiddenCount} arquivo(s)</summary>
              <ul class="item-list">${sortedFiles.slice(PREVIEW_LIMIT).map(renderFileItem).join('\n')}</ul>
            </details>`
          : '';

      return `<section class="card">
        <div class="card-header">
          <h3>${escapeHtml(catLabel)}</h3>
          <span class="meta">${files.length} arquivo(s) • ${formatBytes(catBytes)}</span>
        </div>
        <ul class="item-list">${visibleItems}</ul>
        ${hiddenBlock}
      </section>`;
    })
    .join('\n');

  const renderChecklistGroup = (
    title: string,
    items: Array<{ name: string; tag: string; detail: string }>
  ): string => {
    if (items.length === 0) return '';
    const rows = items
      .map(
        (item) => `<li>
          <label class="check-row">
            <input type="checkbox" />
            <span class="check-body">
              <span class="check-title">${escapeHtml(item.name)}</span>
              <span class="badge badge-info">${escapeHtml(item.tag)}</span>
              <span class="muted mono check-detail">${escapeHtml(item.detail)}</span>
            </span>
          </label>
        </li>`
      )
      .join('\n');
    return `<div class="manual-group">
      <h4>${escapeHtml(title)} <span class="muted">(${items.length})</span></h4>
      <ul class="check-list">${rows}</ul>
    </div>`;
  };

  const manualSection =
    manualInstallCount > 0
      ? `<section class="card card-manual">
          <div class="card-header">
            <div>
              <h2>Plugins e extensões para instalar manualmente</h2>
              <p class="subtitle">Estes itens não foram copiados porque dependem de instalador externo, licença ou Creative Cloud no computador de destino. Marque os itens conforme for reinstalando:</p>
            </div>
            <span class="badge badge-warn">${manualInstallCount} item(ns)</span>
          </div>
          ${renderChecklistGroup(
            'Plugins Nativos',
            nativePlugins.map((p) => ({
              name: p.name,
              tag: NATIVE_KIND_LABELS[p.kind] || p.kind.toUpperCase(),
              detail: p.sourcePath
            }))
          )}
          ${renderChecklistGroup(
            'Extensões UXP (Creative Cloud)',
            uxpPlugins.map((p) => ({
              name: p.name,
              tag: 'UXP',
              detail: p.sourcePath
            }))
          )}
          ${renderChecklistGroup(
            'Extensões CEP com binários nativos (reinstalar em outro sistema)',
            cepWithBinaries.map((ext) => ({
              name: `${ext.name}${ext.version ? ` v${ext.version}` : ''}`,
              tag: 'CEP Nativo',
              detail: `${ext.id} — Binários: ${ext.nativeBinaries.join(', ')}`
            }))
          )}
        </section>`
      : `<section class="card">
          <div class="card-header">
            <h2>Plugins e extensões para instalar manualmente</h2>
            <span class="badge badge-ok">Nenhum pendente</span>
          </div>
          <p class="subtitle">Nenhum plugin nativo, extensão UXP ou extensão CEP com binários nativos foi detectado neste backup.</p>
        </section>`;

  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Relatório de Backup — ${escapeHtml(appName)} (${escapeHtml(manifest.premiereVersion)})</title>
  <style>
    :root {
      --bg: #1e1e1e;
      --surface: #252525;
      --elevated: #2f2f2f;
      --border: #3e3e3e;
      --text: #f5f5f5;
      --text-sec: #b3b3b3;
      --text-muted: #9a9a9a;
      --accent: #1473e6;
      --accent-text: #4b9cf5;
      --ok-bg: #123328;
      --ok-text: #3dbe94;
      --warn-bg: #3b2810;
      --warn-text: #e68619;
      --info-bg: #1a2744;
      --info-text: #7fa3ff;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 32px 20px 56px;
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
      font-size: 14px;
      line-height: 1.5;
    }
    .container { max-width: 980px; margin: 0 auto; }
    header.hero {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 24px;
      margin-bottom: 20px;
    }
    .eyebrow {
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--accent-text);
      margin: 0 0 6px;
    }
    h1 { margin: 0 0 8px; font-size: 22px; font-weight: 700; }
    h2 { margin: 0; font-size: 16px; font-weight: 600; }
    h3 { margin: 0; font-size: 14px; font-weight: 600; }
    h4 { margin: 16px 0 8px; font-size: 13px; font-weight: 600; color: var(--text); }
    .subtitle { margin: 4px 0 0; font-size: 13px; color: var(--text-sec); }
    .stats {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
      gap: 12px;
      margin-top: 18px;
    }
    .stat {
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 12px 14px;
    }
    .stat-label { font-size: 11px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.03em; }
    .stat-value { font-size: 18px; font-weight: 700; margin-top: 2px; font-variant-numeric: tabular-nums; }
    .section-title {
      font-size: 15px;
      font-weight: 600;
      margin: 26px 0 12px;
      color: var(--text);
    }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 16px 18px;
      margin-bottom: 12px;
    }
    .card-manual {
      border-color: rgba(230, 134, 25, 0.55);
      background: linear-gradient(180deg, rgba(59, 40, 16, 0.35), var(--surface) 90px);
    }
    .card-header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 10px;
    }
    .meta { font-size: 12px; color: var(--text-sec); font-variant-numeric: tabular-nums; }
    .item-list, .check-list {
      list-style: none;
      margin: 0;
      padding: 0;
      border-top: 1px solid var(--border);
    }
    .item-list li {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 7px 2px;
      border-bottom: 1px solid rgba(62, 62, 62, 0.5);
      font-size: 13px;
    }
    .item-list li:last-child { border-bottom: none; }
    .item-name { word-break: break-word; }
    .item-main { min-width: 0; }
    .check-list li {
      padding: 8px 2px;
      border-bottom: 1px solid rgba(62, 62, 62, 0.5);
    }
    .check-list li:last-child { border-bottom: none; }
    .check-row {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      cursor: pointer;
    }
    .check-row input[type="checkbox"] {
      margin-top: 3px;
      width: 15px;
      height: 15px;
      accent-color: var(--accent);
      flex-shrink: 0;
    }
    .check-body {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px 8px;
      min-width: 0;
    }
    .check-title { font-weight: 600; font-size: 13px; }
    .check-detail { width: 100%; font-size: 11px; word-break: break-all; }
    .check-row input:checked + .check-body .check-title {
      text-decoration: line-through;
      color: var(--text-muted);
    }
    .badge {
      display: inline-flex;
      align-items: center;
      border-radius: 999px;
      padding: 2px 9px;
      font-size: 11px;
      font-weight: 600;
      white-space: nowrap;
    }
    .badge-ok { background: var(--ok-bg); color: var(--ok-text); }
    .badge-warn { background: var(--warn-bg); color: var(--warn-text); }
    .badge-info { background: var(--info-bg); color: var(--info-text); }
    .muted { color: var(--text-muted); }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; }
    .tabular { font-variant-numeric: tabular-nums; white-space: nowrap; }
    details.more-items { margin-top: 8px; }
    details.more-items summary {
      cursor: pointer;
      color: var(--accent-text);
      font-size: 12px;
      font-weight: 500;
      padding: 4px 0;
    }
    footer.page-footer {
      margin-top: 32px;
      text-align: center;
      font-size: 12px;
      color: var(--text-muted);
    }
    @media print {
      :root {
        --bg: #ffffff;
        --surface: #ffffff;
        --border: #d4d4d8;
        --text: #111827;
        --text-sec: #374151;
        --text-muted: #6b7280;
        --ok-bg: #ecfdf5;
        --ok-text: #065f46;
        --warn-bg: #fffbeb;
        --warn-text: #92400e;
        --info-bg: #eff6ff;
        --info-text: #1e40af;
      }
      body { padding: 0; }
      .card, header.hero { break-inside: avoid; }
    }
  </style>
</head>
<body>
  <div class="container">
    <header class="hero">
      <p class="eyebrow">My Adobe Everywhere • Relatório de Backup</p>
      <h1>${escapeHtml(appName)} ${escapeHtml(manifest.premiereVersion)}</h1>
      <p class="subtitle">
        Perfil: <strong>${escapeHtml(manifest.profileName)}</strong> •
        Origem: <strong>${escapeHtml(formatPlatform(manifest.sourceOs))}</strong> •
        Gerado em: <strong>${escapeHtml(formatDate(manifest.createdAt))}</strong>
      </p>
      <div class="stats">
        <div class="stat">
          <div class="stat-label">Categorias copiadas</div>
          <div class="stat-value">${grouped.size}</div>
        </div>
        <div class="stat">
          <div class="stat-label">Arquivos copiados</div>
          <div class="stat-value">${manifest.files.length.toLocaleString('pt-BR')}</div>
        </div>
        <div class="stat">
          <div class="stat-label">Tamanho total</div>
          <div class="stat-value">${formatBytes(totalBytes)}</div>
        </div>
        <div class="stat">
          <div class="stat-label">Instalar manualmente</div>
          <div class="stat-value">${manualInstallCount}</div>
        </div>
      </div>
    </header>

    ${manualSection}

    <h2 class="section-title">Itens copiados no backup (${grouped.size} categoria${grouped.size === 1 ? '' : 's'})</h2>
    ${
      categorySections ||
      '<section class="card"><p class="subtitle">Nenhum arquivo foi copiado neste backup.</p></section>'
    }

    <footer class="page-footer">
      Gerado localmente por <strong>My Adobe Everywhere</strong> — Desenvolvido por Host Your Horses
    </footer>
  </div>
</body>
</html>
`;
}
