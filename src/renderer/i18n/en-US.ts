import type { CategoryId, RestoreActionKind } from '../../core/types';
import type { Dictionary } from './pt-BR';

const categories: Record<CategoryId, { name: string; description: string }> = {
  workspaces: { name: 'Workspaces', description: 'How your panels are arranged on screen.' },
  shortcuts: { name: 'Keyboard shortcuts', description: 'Your custom shortcuts.' },
  'effect-presets': { name: 'Effect presets', description: 'Saved effects you can reapply in one click.' },
  'sequence-presets': { name: 'Sequence presets', description: 'Sequence settings you created.' },
  'export-presets': { name: 'Export presets', description: 'Export settings used in Media Encoder.' },
  mogrts: { name: 'Motion graphics templates', description: '.mogrt files for titles and animations.' },
  luts: { name: 'Color LUTs', description: 'Looks and color tables used in your projects.' },
  'labels-prefs': { name: 'Label colors and names', description: 'Your label colors and names.' },
  'cep-extensions': { name: 'Extensions and panels', description: 'Third-party panels you installed (CEP).' },
  'uxp-plugins': { name: 'UXP extensions', description: 'Modern extensions installed through Creative Cloud.' },
  'native-plugins': { name: 'Native plugins', description: 'Effect and audio plugins (MediaCore, VST3, AU).' },
  'user-fonts': { name: 'Fonts you installed', description: 'Optional: .ttf, .otf and .ttc fonts.' }
};

const actions: Record<RestoreActionKind, string> = {
  'copy-direct': 'Will be copied',
  convert: 'Will be converted',
  'create-dir': 'Folder will be created',
  'skip-existing': 'Already exists, kept',
  'inventory-only': 'Listed only'
};

export const enUS: Dictionary = {
  app: {
    name: 'My Adobe Everywhere',
    subtitle: 'Backup and migration for your Adobe settings'
  },
  nav: {
    aria: 'Main navigation',
    home: 'Home',
    backup: 'Backup',
    restore: 'Restore',
    history: 'History',
    languageAria: 'Language',
    infoAria: 'Project information'
  },
  info: {
    title: 'About the project',
    developedBy: 'Developed by Host Your Horses',
    supportLabel: 'Support the project:',
    buyMeACoffee: 'Buy Me a Coffee',
    pix: 'Pix',
    githubLabel: 'Code & projects:',
    github: 'GitHub — Host Your Horses'
  },
  common: {
    close: 'Close',
    open: 'Open',
    openFolder: 'Open folder',
    openDestination: 'Open destination',
    scanAgain: 'Check again',
    soon: 'Coming soon',
    available: 'Available',
    technicalDetails: 'Technical details',
    files: (n: number) => (n === 1 ? '1 file' : `${n} files`)
  },
  home: {
    title: 'Take your Adobe settings to any computer',
    subtitle:
      'Save shortcuts, workspaces, presets and more, then restore them on another Windows PC or Mac. Everything stays on your computer; nothing is sent over the internet.',
    backupTitle: 'Create a backup',
    backupBody:
      'Save shortcuts, workspaces, presets and extensions to take to another computer.',
    backupCta: 'Choose what to save',
    restoreTitle: 'Restore a backup',
    restoreBody:
      'Bring settings from a backup to this computer, with a preview before applying.',
    restoreCta: 'Restore a backup',
    historyTitle: 'Restore history',
    historyBody:
      'Every restore creates a restore point so you can undo in 1 click.',
    historyCta: 'View restore points',
    appsTitle: 'Supported apps',
    howTitle: 'How it works',
    step1Title: 'Save',
    step1Body: 'Choose what to take along and create a backup as a folder or a single file.',
    step2Title: 'Carry',
    step2Body: 'Copy the backup to a flash drive or cloud folder and open it on the other computer.',
    step3Title: 'Restore',
    step3Body: 'Review the preview of changes and confirm. You can undo it from History.'
  },
  categories,
  badges: {
    compatible: 'Compatible',
    convert: 'Will be converted',
    checkExtensions: 'Check extensions',
    listOnly: 'List only (not copied across systems)',
    legendTitle: 'What the badges mean',
    legendCompatible: 'can be copied as is.',
    legendConvert: 'we adjust it automatically for the other system.',
    legendCheckExtensions: 'some extensions have files that only work on one system.',
    legendListOnly: 'shown in a list so you can reinstall it by hand on the other computer.'
  },
  card: {
    scope: 'Scope',
    scopeUser: 'User',
    scopeSystem: 'System',
    systemPath: 'Includes system folder',
    cepWarning: (n: number) =>
      n === 1
        ? '1 extension with files that may not work on the other system.'
        : `${n} extensions with files that may not work on the other system.`,
    showPaths: 'Show checked folders',
    hidePaths: 'Hide checked folders',
    pathsTitle: 'Checked folders',
    includeCategory: 'Include category in backup',
    itemsTitle: (n: number) => `Found items (${n})`,
    noItems: 'No files or items found in this category.',
    prevCategory: 'Previous category',
    nextCategory: 'Next category',
    nativeBinariesTag: 'Native binaries'
  },
  backup: {
    sectionApp: '1. Choose the app',
    sectionItems: '2. Choose what to include',
    sectionExport: '3. Choose the format and export',
    manualFolder: 'Choose folder manually',
    versionLabel: 'Version',
    profileLabel: 'Profile',
    targetOsLabel: 'Target',
    targetBoth: 'Both',
    presetLabel: 'Saved preset',
    presetNone: 'Custom',
    savePreset: 'Save preset',
    savePresetPlaceholder: 'Preset name (e.g. Full Premiere)',
    savePresetDone: 'Preset saved!',
    deletePreset: 'Delete preset',
    profileCount: (n: number) => (n === 1 ? '1 profile' : `${n} profiles`),
    openProfileFolder: 'Open profile folder',
    emptyTitle: (app: string) => `We could not find ${app} on this computer`,
    emptyBody: 'Open the app at least once with this user, or choose the folder manually.',
    selectedCount: (n: number, total: number) => `${n} of ${total} items selected`,
    total: 'Selected total',
    formatLegend: 'Backup format',
    formatFolder: 'Open folder',
    formatFolderHint: 'Easy to inspect and to sync with the cloud.',
    formatArchive: 'Single file (.maebackup)',
    formatArchiveHint: 'One file, ideal for a flash drive.',
    export: 'Export backup',
    exportAll: 'Export all apps',
    exporting: 'Exporting…',
    legendToggle: 'Badge legend',
    selectAll: 'Select all',
    clearSelection: 'Clear',
    modalTitleSingle: 'Export backup',
    modalTitleBatch: 'Export all apps',
    modalSummarySingle: (app: string, count: number, files: string, size: string) =>
      `${app} • ${count} categories • ${files} (${size})`,
    modalSummaryBatch: 'All Adobe apps detected on this computer will be exported into subfolders or packages.',
    modalStartCta: 'Choose destination & export',
    modalProcessingTitle: 'Processing backup…',
    modalProcessingHint: 'Keep this window open until it finishes.',
    modalRetry: 'Try again',
    openReport: 'Open report',
    batchSuccessTitle: 'Batch backup complete!',
    batchSuccessBody: (appsCount: number, files: number, size: string) =>
      `${appsCount} app(s) exported (${files} files, ${size}).`,
    needItem: 'Select at least one item to export.',
    progressAria: 'Backup progress',
    phaseCollecting: 'Collecting files…',
    phaseHashing: 'Verifying integrity…',
    phaseWriting: 'Writing the backup…',
    successTitle: 'Backup ready!',
    successBody: (files: string, size: string) => `${files} (${size}) saved.`,
    successTip: 'Keep it on a flash drive or cloud folder to take it to the other computer.',
    errorTitle: 'Could not export the backup'
  },
  openApps: {
    title: 'Close the Adobe apps to continue',
    body: (names: string) => `Open right now: ${names}.`,
    recheck: 'Check again',
    blocked: 'Close the open Adobe apps to continue.'
  },
  restore: {
    stepsAria: 'Restore steps',
    stepChoose: 'Choose backup',
    stepOptions: 'Destination and options',
    stepPreview: 'Review preview',
    stepApply: 'Apply',
    sourceTitle: '1. Choose the backup',
    chooseFile: 'Select .maebackup file',
    chooseFolder: 'Select backup folder',
    loadingBackup: 'Loading and verifying backup integrity…',
    verified: (origin: string) => `Backup verified and intact: ${origin}`,
    available: (n: number) => (n === 1 ? '1 file available' : `${n} files available`),
    loadErrorTitle: 'Could not load the backup',
    optionsTitle: '2. Destination and options',
    targetVersion: 'Target version',
    targetProfile: 'Target profile',
    other: 'Other / new (type it)',
    newVersion: 'New version (e.g. 25.0)',
    newProfile: 'New profile (e.g. Profile-MyName)',
    modeLegend: 'What to do with files that already exist',
    modeMerge: 'Keep what already exists (recommended)',
    modeMergeHint: 'Only adds what is missing; files with the same name are not changed.',
    modeOverwrite: 'Replace what already exists',
    modeOverwriteHint: 'Files with the same name will be overwritten. You can undo it from History.',
    itemsLegend: 'What to restore',
    convertKys: 'Convert shortcuts for the other system (Ctrl ↔ Cmd)',
    debugMode: 'Allow unsigned CEP extensions (PlayerDebugMode)',
    previewTitle: '3. Preview of changes',
    previewButton: 'See preview of changes',
    previewNote: 'Nothing has been changed yet.',
    previewCount: (n: number) => (n === 1 ? '1 item analyzed' : `${n} items analyzed`),
    fullList: 'See full list',
    needTarget: 'Enter the target version and profile to see the preview.',
    actions,
    applyTitle: '4. Apply',
    apply: 'Apply restore',
    applying: 'Applying…',
    progressText: (current: number, total: number) => `Applying ${current} of ${total}`,
    needPreview: 'See the preview of changes to continue.',
    confirmTitle: 'Apply the restore?',
    confirmBody:
      'Before changing any file, we create a restore point. You will be able to undo it from History.',
    confirmOverwriteBody:
      'Existing files with the same name will be replaced. Before that, we create a restore point, and you will be able to undo it from History.',
    confirmApply: 'Apply',
    resultTitle: 'Restore complete!',
    resultBody: (applied: number, converted: number, kept: number) =>
      `${applied} applied, ${converted} converted, ${kept} kept or only listed.`,
    resultTip: 'Restore point created. To undo, open History.',
    warningsTitle: 'Warnings',
    pluginsTitle: (n: number) => `Plugins to reinstall on this computer (${n})`,
    saveChecklist: 'Save list (.md)',
    upia: 'Adobe extension installer (UPIA) detected',
    applyErrorTitle: 'Could not apply the restore'
  },
  history: {
    title: 'Restore history',
    intro:
      'Every restore creates a restore point. If something is not as expected, you can go back to the previous state.',
    entryTitle: (date: string) => `Restore point from ${date}`,
    entryDetail: (source: string, version: string, profile: string) =>
      `Came from ${source}, applied to ${version} / ${profile}`,
    undo: 'Undo restore',
    undoing: 'Undoing…',
    progressText: (current: number, total: number) => `Restoring ${current} of ${total}`,
    undoAria: (date: string) => `Undo the restore from ${date}`,
    delete: 'Delete',
    deleteAria: (date: string) => `Delete the restore point from ${date}`,
    undone: (date: string) => `Restore from ${date} undone successfully.`,
    confirmUndoTitle: 'Undo this restore?',
    confirmUndoBody: (date: string) =>
      `Files go back to how they were on ${date}. Files created by the restore will be removed.`,
    confirmDeleteTitle: 'Delete this restore point?',
    confirmDeleteBody: 'After that, this restore can no longer be undone.',
    emptyTitle: 'No restore points yet',
    emptyBody: 'They show up here after each restore.',
    emptyCta: 'Restore a backup',
    storageLabel: (size: string) => `Space used: ${size}`,
    retentionLabel: 'Keep automatically',
    retentionUnlimited: 'All (unlimited)',
    retentionCount: (n: number) => `Last ${n} points`,
    errorTitle: 'Could not complete the action'
  },
  errors: {
    integrity:
      'This backup looks corrupted or was changed. Nothing was restored. Create a new backup and try again.',
    zipSlip: 'This file contains unsafe paths and was blocked. Nothing was restored.',
    notBackup:
      'This does not look like a MyAdobeEverywhere backup. Choose a .maebackup file or a backup folder.',
    generic: 'Something went wrong. Try again; if it keeps happening, check the technical details.'
  }
};
