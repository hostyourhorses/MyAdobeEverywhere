import { AdobeAppId, BackupManifest, CategoryId, NativeInventoryItem } from './types';

export type ReportLang = 'pt-BR' | 'en-US';

const APP_NAMES: Record<AdobeAppId, string> = {
  premiere: 'Adobe Premiere Pro',
  'after-effects': 'Adobe After Effects',
  photoshop: 'Adobe Photoshop',
  illustrator: 'Adobe Illustrator'
};

const REPORT_COPY: Record<
  ReportLang,
  {
    htmlLang: string;
    eyebrow: string;
    titlePrefix: string;
    profile: string;
    origin: string;
    generatedAt: string;
    statCategories: string;
    statFiles: string;
    statSize: string;
    statManual: string;
    manualTitle: string;
    manualSubtitle: string;
    manualCount: (n: number) => string;
    manualNoneBadge: string;
    manualNoneText: string;
    showDetails: string;
    hideDetails: string;
    cepPanelType: string;
    cepHasBinaries: string;
    cepCopied: string;
    cepMeta: (exts: number, files: number, size: string) => string;
    catMeta: (files: number, size: string) => string;
    moreFiles: (n: number) => string;
    copiedSectionTitle: (n: number) => string;
    noFilesCopied: string;
    footer: string;
    categories: Record<CategoryId, string>;
    friendlyKinds: Record<NativeInventoryItem['kind'], string>;
    bundleIdPrefix: string;
    binariesPrefix: string;
    folderPrefix: string;
    modulesSuffix: (n: number) => string;
  }
> = {
  'pt-BR': {
    htmlLang: 'pt-BR',
    eyebrow: 'My Adobe Everywhere • Relatório de Backup',
    titlePrefix: 'Relatório de Backup',
    profile: 'Perfil',
    origin: 'Origem',
    generatedAt: 'Gerado em',
    statCategories: 'Categorias copiadas',
    statFiles: 'Arquivos copiados',
    statSize: 'Tamanho total',
    statManual: 'Instalar manualmente',
    manualTitle: 'Programas e plugins para instalar manualmente',
    manualSubtitle:
      'Estes softwares dependem de instalador externo ou Creative Cloud no novo computador. Marque conforme for instalando:',
    manualCount: (n) => `${n} para instalar`,
    manualNoneBadge: 'Nenhum pendente',
    manualNoneText:
      'Nenhum plugin nativo, extensão UXP ou painel com instalador externo foi detectado neste backup.',
    showDetails: 'Ver detalhes técnicos',
    hideDetails: 'Ocultar detalhes técnicos',
    cepPanelType: 'Painel / Extensão com Instalador',
    cepHasBinaries: 'Possui binários nativos',
    cepCopied: 'Copiada',
    cepMeta: (exts, files, size) => `${exts} extensão(ões) • ${files} arquivos • ${size}`,
    catMeta: (files, size) => `${files} arquivo(s) • ${size}`,
    moreFiles: (n) => `Mostrar mais ${n} arquivo(s)`,
    copiedSectionTitle: (n) => `Itens copiados no backup (${n} categoria${n === 1 ? '' : 's'})`,
    noFilesCopied: 'Nenhum arquivo foi copiado neste backup.',
    footer: 'Gerado localmente por <strong>My Adobe Everywhere</strong> — Desenvolvido por Host Your Horses',
    categories: {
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
    },
    friendlyKinds: {
      mediacore: 'Plugin de Vídeo / Efeito',
      vst3: 'Plugin de Áudio',
      au: 'Plugin de Áudio',
      uxp: 'Extensão Creative Cloud'
    },
    bundleIdPrefix: 'Bundle ID',
    binariesPrefix: 'Binários detectados',
    folderPrefix: 'Pasta',
    modulesSuffix: (n: number) => `${n} módulos`
  },
  'en-US': {
    htmlLang: 'en-US',
    eyebrow: 'My Adobe Everywhere • Backup Report',
    titlePrefix: 'Backup Report',
    profile: 'Profile',
    origin: 'Origin',
    generatedAt: 'Generated at',
    statCategories: 'Copied categories',
    statFiles: 'Copied files',
    statSize: 'Total size',
    statManual: 'Install manually',
    manualTitle: 'Programs & plugins to install manually',
    manualSubtitle:
      'These items require an external installer or Creative Cloud on the new computer. Check them off as you install:',
    manualCount: (n) => `${n} to install`,
    manualNoneBadge: 'None pending',
    manualNoneText:
      'No native plugins, UXP extensions, or CEP panels requiring an external installer were detected in this backup.',
    showDetails: 'Show technical details',
    hideDetails: 'Hide technical details',
    cepPanelType: 'Panel / Extension with Installer',
    cepHasBinaries: 'Includes native binaries',
    cepCopied: 'Copied',
    cepMeta: (exts, files, size) => `${exts} extension(s) • ${files} files • ${size}`,
    catMeta: (files, size) => `${files} file(s) • ${size}`,
    moreFiles: (n) => `Show ${n} more file(s)`,
    copiedSectionTitle: (n) => `Items copied in backup (${n} ${n === 1 ? 'category' : 'categories'})`,
    noFilesCopied: 'No files were copied in this backup.',
    footer: 'Generated locally by <strong>My Adobe Everywhere</strong> — Developed by Host Your Horses',
    categories: {
      workspaces: 'Workspaces',
      shortcuts: 'Keyboard shortcuts',
      'effect-presets': 'Effect presets',
      'sequence-presets': 'Sequence presets',
      'export-presets': 'Export presets',
      mogrts: 'Motion graphics templates (.mogrt)',
      luts: 'Color LUTs',
      'labels-prefs': 'Label colors and names',
      'cep-extensions': 'Extensions and panels (CEP)',
      'uxp-plugins': 'UXP extensions',
      'native-plugins': 'Native plugins',
      'user-fonts': 'User-installed fonts'
    },
    friendlyKinds: {
      mediacore: 'Video / Effect Plugin',
      vst3: 'Audio Plugin',
      au: 'Audio Plugin',
      uxp: 'Creative Cloud Extension'
    },
    bundleIdPrefix: 'Bundle ID',
    binariesPrefix: 'Detected binaries',
    folderPrefix: 'Folder',
    modulesSuffix: (n: number) => `${n} modules`
  }
};

const TECHNICAL_MODULE_LABELS: Record<NativeInventoryItem['kind'], string> = {
  mediacore: 'MediaCore',
  vst3: 'VST3',
  au: 'Audio Unit (AU)',
  uxp: 'UXP'
};

function toFriendlyPluginName(rawName: string): string {
  return rawName
    .replace(/\.(vst3|component|plugin|bundle|aex|prm|8bf|aip)$/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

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

function formatDate(iso: string, lang: ReportLang): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(lang, {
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

export function buildReportHtml(manifest: BackupManifest, lang: ReportLang = 'pt-BR'): string {
  const copy = REPORT_COPY[lang];
  const appName = APP_NAMES[manifest.appId] || manifest.appId;
  const totalBytes = manifest.files.reduce((acc, f) => acc + f.size, 0);

  const cepWithBinaries = manifest.cepAlerts.filter((e) => e.nativeBinaries.length > 0);

  // Agrupa plugins nativos e UXP pelo nome amigável e também agrupa módulos da mesma suíte (ex.: ASAF *)
  interface GroupedManualPlugin {
    friendlyName: string;
    friendlyType: string;
    vendor?: string;
    technicalModules: Array<{ moduleLabel: string; rawName: string; sourcePath: string }>;
  }

  const pluginGroupsMap = new Map<string, GroupedManualPlugin>();
  for (const item of manifest.nativeInventory) {
    const friendlyName = item.displayName || toFriendlyPluginName(item.name);
    const friendlyType = copy.friendlyKinds[item.kind] || 'Plugin';
    const key = `${friendlyType}::${friendlyName.toLowerCase()}`;
    const existing = pluginGroupsMap.get(key);
    const moduleInfo = {
      moduleLabel: TECHNICAL_MODULE_LABELS[item.kind] || item.kind.toUpperCase(),
      rawName: item.name,
      sourcePath: item.sourcePath
    };
    if (existing) {
      existing.technicalModules.push(moduleInfo);
      if (!existing.vendor && item.vendor) existing.vendor = item.vendor;
    } else {
      pluginGroupsMap.set(key, {
        friendlyName,
        friendlyType,
        vendor: item.vendor,
        technicalModules: [moduleInfo]
      });
    }
  }

  // Segundo passe: agrupa suítes com 2+ módulos que compartilham o mesmo prefixo inicial (ex.: "ASAF ...")
  const suiteBuckets = new Map<string, GroupedManualPlugin[]>();
  for (const group of pluginGroupsMap.values()) {
    const firstWord = group.friendlyName.split(/\s+/)[0] || group.friendlyName;
    const suiteKey = `${group.friendlyType}::${firstWord.toLowerCase()}`;
    const list = suiteBuckets.get(suiteKey) || [];
    list.push(group);
    suiteBuckets.set(suiteKey, list);
  }

  const consolidatedNativePlugins: GroupedManualPlugin[] = [];
  for (const list of suiteBuckets.values()) {
    if (list.length >= 2) {
      const firstWord = list[0].friendlyName.split(/\s+/)[0] || list[0].friendlyName;
      if (firstWord.length >= 3) {
        consolidatedNativePlugins.push({
          friendlyName: `${firstWord} (${copy.modulesSuffix(list.length)})`,
          friendlyType: list[0].friendlyType,
          vendor: list.find((g) => g.vendor)?.vendor,
          technicalModules: list.flatMap((g) => g.technicalModules)
        });
        continue;
      }
    }
    consolidatedNativePlugins.push(...list);
  }

  const groupedManualItems: Array<{
    friendlyName: string;
    friendlyType: string;
    technicalDetails: string[];
  }> = [
    ...consolidatedNativePlugins.map((g) => ({
      friendlyName: g.friendlyName,
      friendlyType: g.vendor ? `${g.friendlyType} • ${g.vendor}` : g.friendlyType,
      technicalDetails: g.technicalModules.map(
        (m) => `[${m.moduleLabel}] ${m.rawName} — ${m.sourcePath}`
      )
    })),
    ...cepWithBinaries.map((ext) => ({
      friendlyName: `${ext.name}${ext.version ? ` (v${ext.version})` : ''}`,
      friendlyType: copy.cepPanelType,
      technicalDetails: [
        `${copy.bundleIdPrefix}: ${ext.id}`,
        `${copy.binariesPrefix}: ${ext.nativeBinaries.join(', ')}`,
        ...(ext.path ? [`${copy.folderPrefix}: ${ext.path}`] : [])
      ]
    }))
  ].sort((a, b) => a.friendlyName.localeCompare(b.friendlyName));

  const manualInstallCount = groupedManualItems.length;

  // Agrupa arquivos copiados por categoria
  const grouped = new Map<CategoryId, BackupManifest['files']>();
  for (const file of manifest.files) {
    const list = grouped.get(file.category) || [];
    list.push(file);
    grouped.set(file.category, list);
  }

  const categorySections = Array.from(grouped.entries())
    .map(([categoryId, files]) => {
      const catLabel = copy.categories[categoryId] || categoryId;
      const catBytes = files.reduce((acc, f) => acc + f.size, 0);

      // Para CEP, exibe a lista limpa das extensões em vez de milhares de arquivos internos
      if (categoryId === 'cep-extensions' && manifest.cepAlerts.length > 0) {
        const extRows = manifest.cepAlerts
          .map((ext) => {
            const hasBins = ext.nativeBinaries.length > 0;
            const badge = hasBins
              ? `<span class="badge badge-warn">${escapeHtml(copy.cepHasBinaries)}</span>`
              : `<span class="badge badge-ok">${escapeHtml(copy.cepCopied)}</span>`;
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
            <span class="meta">${escapeHtml(copy.cepMeta(manifest.cepAlerts.length, files.length, formatBytes(catBytes)))}</span>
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
              <summary>${escapeHtml(copy.moreFiles(hiddenCount))}</summary>
              <ul class="item-list">${sortedFiles.slice(PREVIEW_LIMIT).map(renderFileItem).join('\n')}</ul>
            </details>`
          : '';

      return `<section class="card">
        <div class="card-header">
          <h3>${escapeHtml(catLabel)}</h3>
          <span class="meta">${escapeHtml(copy.catMeta(files.length, formatBytes(catBytes)))}</span>
        </div>
        <ul class="item-list">${visibleItems}</ul>
        ${hiddenBlock}
      </section>`;
    })
    .join('\n');

  const manualSection =
    manualInstallCount > 0
      ? `<section class="card card-manual">
          <div class="card-header">
            <div>
              <h2>${escapeHtml(copy.manualTitle)}</h2>
              <p class="subtitle">${escapeHtml(copy.manualSubtitle)}</p>
            </div>
            <div class="header-actions">
              <span class="badge badge-warn">${escapeHtml(copy.manualCount(manualInstallCount))}</span>
              <button type="button" class="btn-toggle" onclick="toggleTechDetails(this)" data-open="false">
                ${escapeHtml(copy.showDetails)}
              </button>
            </div>
          </div>
          <ul class="check-list">
            ${groupedManualItems
              .map(
                (item) => `<li>
                  <label class="check-row">
                    <input type="checkbox" />
                    <span class="check-body">
                      <span class="check-title">${escapeHtml(item.friendlyName)}</span>
                      <span class="badge badge-info">${escapeHtml(item.friendlyType)}</span>
                      <span class="tech-details muted mono" hidden>
                        ${item.technicalDetails.map((d) => `<span>${escapeHtml(d)}</span>`).join('')}
                      </span>
                    </span>
                  </label>
                </li>`
              )
              .join('\n')}
          </ul>
        </section>`
      : `<section class="card">
          <div class="card-header">
            <h2>${escapeHtml(copy.manualTitle)}</h2>
            <span class="badge badge-ok">${escapeHtml(copy.manualNoneBadge)}</span>
          </div>
          <p class="subtitle">${escapeHtml(copy.manualNoneText)}</p>
        </section>`;

  return `<!doctype html>
<html lang="${copy.htmlLang}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(copy.titlePrefix)} — ${escapeHtml(appName)} (${escapeHtml(manifest.premiereVersion)})</title>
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
    .header-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .btn-toggle {
      background: var(--bg);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 5px 10px;
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
    }
    .btn-toggle:hover { border-color: var(--accent-text); color: var(--accent-text); }
    .tech-details {
      display: flex;
      flex-direction: column;
      gap: 2px;
      width: 100%;
      margin-top: 4px;
      padding: 6px 8px;
      border-radius: 6px;
      background: rgba(0, 0, 0, 0.25);
      font-size: 11px;
      word-break: break-all;
    }
    .tech-details[hidden] { display: none; }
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
      <p class="eyebrow">${escapeHtml(copy.eyebrow)}</p>
      <h1>${escapeHtml(appName)} ${escapeHtml(manifest.premiereVersion)}</h1>
      <p class="subtitle">
        ${escapeHtml(copy.profile)}: <strong>${escapeHtml(manifest.profileName)}</strong> •
        ${escapeHtml(copy.origin)}: <strong>${escapeHtml(formatPlatform(manifest.sourceOs))}</strong> •
        ${escapeHtml(copy.generatedAt)}: <strong>${escapeHtml(formatDate(manifest.createdAt, lang))}</strong>
      </p>
      <div class="stats">
        <div class="stat">
          <div class="stat-label">${escapeHtml(copy.statCategories)}</div>
          <div class="stat-value">${grouped.size}</div>
        </div>
        <div class="stat">
          <div class="stat-label">${escapeHtml(copy.statFiles)}</div>
          <div class="stat-value">${manifest.files.length.toLocaleString(lang)}</div>
        </div>
        <div class="stat">
          <div class="stat-label">${escapeHtml(copy.statSize)}</div>
          <div class="stat-value">${formatBytes(totalBytes)}</div>
        </div>
        <div class="stat">
          <div class="stat-label">${escapeHtml(copy.statManual)}</div>
          <div class="stat-value">${manualInstallCount}</div>
        </div>
      </div>
    </header>

    ${manualSection}

    <h2 class="section-title">${escapeHtml(copy.copiedSectionTitle(grouped.size))}</h2>
    ${
      categorySections ||
      `<section class="card"><p class="subtitle">${escapeHtml(copy.noFilesCopied)}</p></section>`
    }

    <footer class="page-footer">
      ${copy.footer}
    </footer>
  </div>
  <script>
    function toggleTechDetails(btn) {
      var open = btn.getAttribute('data-open') === 'true';
      var next = !open;
      btn.setAttribute('data-open', String(next));
      btn.textContent = next ? ${JSON.stringify(copy.hideDetails)} : ${JSON.stringify(copy.showDetails)};
      var nodes = document.querySelectorAll('.tech-details');
      for (var i = 0; i < nodes.length; i++) {
        nodes[i].hidden = !next;
      }
    }
  </script>
</body>
</html>
`;
}
