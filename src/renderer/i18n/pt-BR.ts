import type { CategoryId, RestoreActionKind } from '../../core/types';

const categories: Record<CategoryId, { name: string; description: string }> = {
  workspaces: { name: 'Workspaces', description: 'Disposição dos painéis na tela.' },
  shortcuts: { name: 'Atalhos de teclado', description: 'Seus atalhos personalizados.' },
  'effect-presets': { name: 'Presets de efeitos', description: 'Efeitos salvos para reaplicar com um clique.' },
  'sequence-presets': { name: 'Presets de sequência', description: 'Configurações de sequência que você criou.' },
  'export-presets': { name: 'Presets de exportação', description: 'Ajustes de exportação usados no Media Encoder.' },
  mogrts: { name: 'Templates de motion graphics', description: 'Arquivos .mogrt de títulos e animações.' },
  luts: { name: 'LUTs de cor', description: 'Looks e tabelas de cor usados nos projetos.' },
  'labels-prefs': { name: 'Cores e nomes de labels', description: 'Suas cores e nomes de labels.' },
  'cep-extensions': { name: 'Extensões e painéis', description: 'Painéis de terceiros instalados (CEP).' },
  'uxp-plugins': { name: 'Extensões UXP', description: 'Extensões modernas, instaladas pelo Creative Cloud.' },
  'native-plugins': { name: 'Plugins nativos', description: 'Plugins de efeitos e áudio (MediaCore, VST3, AU).' },
  'user-fonts': { name: 'Fontes instaladas por você', description: 'Opcional: fontes .ttf, .otf e .ttc.' }
};

const actions: Record<RestoreActionKind, string> = {
  'copy-direct': 'Será copiado',
  convert: 'Será convertido',
  'create-dir': 'Pasta será criada',
  'skip-existing': 'Já existe, mantido',
  'inventory-only': 'Apenas listado'
};

export const ptBR = {
  app: {
    name: 'My Adobe Everywhere',
    subtitle: 'Backup e migração das suas configurações Adobe'
  },
  nav: {
    aria: 'Navegação principal',
    home: 'Início',
    backup: 'Backup',
    restore: 'Restaurar',
    history: 'Histórico',
    languageAria: 'Idioma',
    infoAria: 'Informações sobre o projeto'
  },
  info: {
    title: 'Sobre o projeto',
    developedBy: 'Desenvolvido por Host Your Horses',
    supportLabel: 'Suporte o projeto:',
    buyMeACoffee: 'Buy Me a Coffee',
    pix: 'Pix',
    githubLabel: 'Código e projetos:',
    github: 'GitHub — Host Your Horses'
  },
  common: {
    close: 'Fechar',
    open: 'Abrir',
    openFolder: 'Abrir pasta',
    openDestination: 'Abrir destino',
    scanAgain: 'Verificar de novo',
    soon: 'Em breve',
    available: 'Disponível',
    technicalDetails: 'Detalhes técnicos',
    files: (n: number) => (n === 1 ? '1 arquivo' : `${n} arquivos`)
  },
  home: {
    title: 'Leve suas configurações Adobe para qualquer computador',
    subtitle:
      'Salve atalhos, workspaces, presets e mais, e restaure em outro Windows ou Mac. Tudo fica no seu computador; nada é enviado pela internet.',
    backupTitle: 'Fazer backup',
    backupBody:
      'Salve atalhos, workspaces, presets e extensões para levar a outro computador.',
    backupCta: 'Escolher o que salvar',
    restoreTitle: 'Restaurar backup',
    restoreBody:
      'Traga as configurações de um backup para este computador, com prévia antes de aplicar.',
    restoreCta: 'Restaurar um backup',
    historyTitle: 'Histórico de restaurações',
    historyBody:
      'Cada restauração cria um ponto de restauração para desfazer com 1 clique.',
    historyCta: 'Ver pontos de restauração',
    appsTitle: 'Apps compatíveis',
    howTitle: 'Como funciona',
    step1Title: 'Salve',
    step1Body: 'Escolha o que levar e gere um backup em pasta ou em um único arquivo.',
    step2Title: 'Leve',
    step2Body: 'Copie o backup para um pendrive ou pasta de nuvem e abra no outro computador.',
    step3Title: 'Restaure',
    step3Body: 'Veja a prévia das mudanças e confirme. Dá para desfazer pelo Histórico.'
  },
  categories,
  badges: {
    compatible: 'Compatível',
    convert: 'Será convertido',
    checkExtensions: 'Verificar extensões',
    listOnly: 'Só lista (não copia entre sistemas)',
    legendTitle: 'O que significam os selos',
    legendCompatible: 'pode ser copiado como está.',
    legendConvert: 'ajustamos automaticamente para o outro sistema.',
    legendCheckExtensions: 'algumas extensões têm arquivos que só funcionam em um sistema.',
    legendListOnly: 'aparece na lista para você reinstalar à mão no outro computador.'
  },
  card: {
    scope: 'Escopo',
    scopeUser: 'Usuário',
    scopeSystem: 'Sistema',
    systemPath: 'Inclui pasta do sistema',
    cepWarning: (n: number) =>
      n === 1
        ? '1 extensão com arquivos que podem não funcionar no outro sistema.'
        : `${n} extensões com arquivos que podem não funcionar no outro sistema.`,
    showPaths: 'Mostrar pastas verificadas',
    hidePaths: 'Ocultar pastas verificadas',
    pathsTitle: 'Pastas verificadas',
    includeCategory: 'Incluir categoria no backup',
    itemsTitle: (n: number) => `Itens encontrados (${n})`,
    noItems: 'Nenhum arquivo ou item encontrado nesta categoria.',
    prevCategory: 'Categoria anterior',
    nextCategory: 'Próxima categoria',
    nativeBinariesTag: 'Binários nativos'
  },
  backup: {
    sectionApp: '1. Escolha o app',
    sectionItems: '2. Escolha o que incluir',
    sectionExport: '3. Escolha o formato e exporte',
    manualFolder: 'Escolher pasta manualmente',
    versionLabel: 'Versão',
    profileLabel: 'Perfil',
    targetOsLabel: 'Destino',
    targetBoth: 'Ambos',
    presetLabel: 'Perfil salvo',
    presetNone: 'Personalizado',
    savePreset: 'Salvar perfil',
    savePresetPlaceholder: 'Nome do perfil (ex.: Premiere Completo)',
    savePresetDone: 'Perfil salvo!',
    deletePreset: 'Excluir perfil',
    profileCount: (n: number) => (n === 1 ? '1 perfil' : `${n} perfis`),
    openProfileFolder: 'Abrir pasta do perfil',
    emptyTitle: (app: string) => `Não encontramos o ${app} neste computador`,
    emptyBody: 'Abra o app ao menos uma vez com este usuário ou escolha a pasta manualmente.',
    selectedCount: (n: number, total: number) => `${n} de ${total} itens selecionados`,
    total: 'Total selecionado',
    formatLegend: 'Formato do backup',
    formatFolder: 'Pasta aberta',
    formatFolderHint: 'Fácil de conferir e de sincronizar na nuvem.',
    formatArchive: 'Arquivo único (.maebackup)',
    formatArchiveHint: 'Um só arquivo, ideal para levar em pendrive.',
    export: 'Exportar backup',
    exportAll: 'Exportar todos os apps',
    exporting: 'Exportando…',
    legendToggle: 'Legenda dos selos',
    selectAll: 'Marcar todos',
    clearSelection: 'Limpar',
    modalTitleSingle: 'Exportar backup',
    modalTitleBatch: 'Exportar todos os apps',
    modalSummarySingle: (app: string, count: number, files: string, size: string) =>
      `${app} • ${count} categorias • ${files} (${size})`,
    modalSummaryBatch: 'Todos os aplicativos Adobe detectados neste computador serão exportados em subpastas ou pacotes.',
    modalStartCta: 'Escolher destino e exportar',
    modalProcessingTitle: 'Processando backup…',
    modalProcessingHint: 'Mantenha esta janela aberta até a conclusão.',
    modalRetry: 'Tentar novamente',
    openReport: 'Abrir relatório',
    batchSuccessTitle: 'Backup em lote pronto!',
    batchSuccessBody: (appsCount: number, files: number, size: string) =>
      `${appsCount} app(s) exportados (${files} arquivos, ${size}).`,
    needItem: 'Marque ao menos um item para exportar.',
    progressAria: 'Progresso do backup',
    phaseCollecting: 'Coletando arquivos…',
    phaseHashing: 'Verificando integridade…',
    phaseWriting: 'Gravando o backup…',
    successTitle: 'Backup pronto!',
    successBody: (files: string, size: string) => `${files} (${size}) salvos.`,
    successTip: 'Guarde em um pendrive ou pasta de nuvem para levar ao outro computador.',
    errorTitle: 'Não foi possível exportar o backup'
  },
  openApps: {
    title: 'Feche os apps Adobe para continuar',
    body: (names: string) => `Abertos agora: ${names}.`,
    recheck: 'Verificar de novo',
    blocked: 'Feche os apps Adobe abertos para continuar.'
  },
  restore: {
    stepsAria: 'Etapas da restauração',
    stepChoose: 'Escolher backup',
    stepOptions: 'Destino e opções',
    stepPreview: 'Revisar prévia',
    stepApply: 'Aplicar',
    sourceTitle: '1. Escolha o backup',
    chooseFile: 'Selecionar arquivo .maebackup',
    chooseFolder: 'Selecionar pasta de backup',
    loadingBackup: 'Carregando e verificando integridade do backup…',
    verified: (origin: string) => `Backup verificado e íntegro: ${origin}`,
    available: (n: number) => (n === 1 ? '1 arquivo disponível' : `${n} arquivos disponíveis`),
    loadErrorTitle: 'Não foi possível carregar o backup',
    optionsTitle: '2. Destino e opções',
    targetVersion: 'Versão de destino',
    targetProfile: 'Perfil de destino',
    other: 'Outro / novo (digitar)',
    newVersion: 'Nova versão (ex.: 25.0)',
    newProfile: 'Novo perfil (ex.: Profile-MeuNome)',
    modeLegend: 'O que fazer com arquivos que já existem',
    modeMerge: 'Manter o que já existe (recomendado)',
    modeMergeHint: 'Só adiciona o que falta; arquivos com o mesmo nome não são alterados.',
    modeOverwrite: 'Substituir o que já existe',
    modeOverwriteHint: 'Arquivos com o mesmo nome serão sobrescritos. Dá para desfazer pelo Histórico.',
    itemsLegend: 'O que restaurar',
    convertKys: 'Converter atalhos para o outro sistema (Ctrl ↔ Cmd)',
    debugMode: 'Permitir extensões CEP não assinadas (PlayerDebugMode)',
    previewTitle: '3. Prévia das mudanças',
    previewButton: 'Ver prévia das mudanças',
    previewNote: 'Nada foi alterado ainda.',
    previewCount: (n: number) => (n === 1 ? '1 item analisado' : `${n} itens analisados`),
    fullList: 'Ver lista completa',
    needTarget: 'Informe a versão e o perfil de destino para ver a prévia.',
    actions,
    applyTitle: '4. Aplicar',
    apply: 'Aplicar restauração',
    applying: 'Aplicando…',
    progressText: (current: number, total: number) => `Aplicando ${current} de ${total}`,
    needPreview: 'Veja a prévia das mudanças para continuar.',
    confirmTitle: 'Aplicar a restauração?',
    confirmBody:
      'Antes de alterar qualquer arquivo, criamos um ponto de restauração. Você poderá desfazer pelo Histórico.',
    confirmOverwriteBody:
      'Arquivos existentes com o mesmo nome serão substituídos. Antes disso, criamos um ponto de restauração, e você poderá desfazer pelo Histórico.',
    confirmApply: 'Aplicar',
    resultTitle: 'Restauração concluída!',
    resultBody: (applied: number, converted: number, kept: number) =>
      `${applied} aplicados, ${converted} convertidos, ${kept} mantidos ou apenas listados.`,
    resultTip: 'Ponto de restauração criado. Para desfazer, abra o Histórico.',
    warningsTitle: 'Avisos',
    pluginsTitle: (n: number) => `Plugins para reinstalar neste computador (${n})`,
    saveChecklist: 'Salvar lista (.md)',
    upia: 'Instalador de extensões da Adobe (UPIA) detectado',
    applyErrorTitle: 'Não foi possível aplicar a restauração'
  },
  history: {
    title: 'Histórico de restaurações',
    intro:
      'Cada restauração cria um ponto de restauração. Se algo não ficar como esperado, você pode voltar ao estado anterior.',
    entryTitle: (date: string) => `Ponto de restauração de ${date}`,
    entryDetail: (source: string, version: string, profile: string) =>
      `Veio de ${source}, aplicado em ${version} / ${profile}`,
    undo: 'Desfazer restauração',
    undoing: 'Desfazendo…',
    progressText: (current: number, total: number) => `Restaurando ${current} de ${total}`,
    undoAria: (date: string) => `Desfazer a restauração de ${date}`,
    delete: 'Excluir',
    deleteAria: (date: string) => `Excluir o ponto de restauração de ${date}`,
    undone: (date: string) => `Restauração de ${date} desfeita com sucesso.`,
    confirmUndoTitle: 'Desfazer esta restauração?',
    confirmUndoBody: (date: string) =>
      `Os arquivos voltam ao estado de ${date}. Arquivos criados pela restauração serão removidos.`,
    confirmDeleteTitle: 'Excluir este ponto de restauração?',
    confirmDeleteBody: 'Depois disso não será possível desfazer essa restauração.',
    emptyTitle: 'Nenhum ponto de restauração ainda',
    emptyBody: 'Eles aparecem aqui depois de cada restauração.',
    emptyCta: 'Restaurar um backup',
    storageLabel: (size: string) => `Espaço ocupado: ${size}`,
    retentionLabel: 'Manter automaticamente',
    retentionUnlimited: 'Todos (sem limite)',
    retentionCount: (n: number) => `Últimos ${n} pontos`,
    errorTitle: 'Não foi possível concluir a ação'
  },
  errors: {
    integrity:
      'Este backup parece estar corrompido ou foi alterado. Nada foi restaurado. Gere um novo backup e tente de novo.',
    zipSlip: 'Este arquivo contém caminhos inseguros e foi bloqueado. Nada foi restaurado.',
    notBackup:
      'Isso não parece ser um backup do MyAdobeEverywhere. Escolha um arquivo .maebackup ou a pasta de um backup.',
    generic: 'Algo deu errado. Tente de novo; se continuar, veja os detalhes técnicos.'
  }
};

export type Dictionary = typeof ptBR;
