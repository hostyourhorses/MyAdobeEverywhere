# Changelog

## [0.2.0] - 2026-12-14
### FEAT-012: Relatório HTML Elegante do Backup (`RELATÓRIO.html`)
- `reportHtml.ts`: gerador standalone 100% offline (Adobe Spectrum Dark + `@media print`) listando itens copiados por categoria (workspaces, presets, extensões CEP, fontes, etc.) e checklist interativo de plugins nativos, UXP e CEP com binários que precisam de instalador externo.
- `backupEngine.ts`: geração automática de `RELATÓRIO.html` dentro da pasta do backup (`folder`) e ao lado do arquivo `.maebackup` (`archive`, além de incluído no pacote).
- `BackupExportModal.tsx`: botão **Abrir relatório** no modal de conclusão.

### FEAT-011: Compactação da UI de Backup
- `BackupScanPage.tsx` & `CategoryCheckCard.tsx`: Passo 1 unificado (App + Versão + Perfil + caminho), legenda de selos recolhível, grid responsivo de 3 colunas alinhado por altura e barra fixa inferior (`sticky`).
- `BackupExportModal.tsx`: painel centralizado para escolha de formato, progresso ao vivo por fase e resumo final.
- `TopBar.tsx`: ajuste de responsividade para evitar corte do botão Info em janelas `960px+`.

## [0.10.0] - 2026-12-11
### FEAT-010: Backup em Lote e Retenção de Rollbacks
- `backupEngine.ts`: função `runBatchBackup` para exportar todos os apps Adobe detectados em uma única operação.
- `restoreEngine.ts`: `getRollbacksTotalBytes` e `pruneOldRollbacks` para controle automático do histórico de snapshots.
- `BackupScanPage.tsx` & `RollbackPage.tsx`: botão "Exportar todos os apps", indicador de espaço ocupado e seletor de retenção automática.

## [0.9.0] - 2026-12-11
### FEAT-009: Robustez Multi-App, Associação .maebackup e Progresso
- `systemTools.ts`: `ProcessGuard` ampliado para detectar Premiere Pro, Media Encoder, After Effects, Photoshop e Illustrator, com `pgrep -x` no macOS.
- `restoreEngine.ts`: progresso em tempo real (`executeRestore` e `rollbackRestore`) e aviso explícito no plano para atalhos cross-OS não-`.kys` (`.psp`, `aeks/`).
- `main/index.ts` & `preload/index.ts`: abertura direta de arquivos `.maebackup` via associação de extensão (`open-file`, `second-instance`, `process.argv`) e canais IPC de progresso.
- `RestorePage.tsx` & `RollbackPage.tsx`: barras de progresso acessíveis e carregamento automático do backup aberto pelo SO.

## [0.8.0] - 2026-12-11
### FEAT-008: Polimento de UI, Textos e Acessibilidade
- Centralização completa dos textos em `src/renderer/i18n/` (`pt-BR` e `en-US`) com linguagem simples, um nome por conceito e persistência do idioma (`REG-012`, `RF-014`).
- Melhoria de acessibilidade e contraste (`#9A9A9A`, variantes semânticas, `aria-current`, `aria-expanded`, `role="progressbar"`, `role="status"`/`alert`, `prefers-reduced-motion`).
- Novo fluxo na tela Restaurar (Stepper de 4 passos, listas de versão/perfil, prévia resumida, mensagens de erro amigáveis e `ConfirmDialog` via `<dialog>` nativo antes de ações irreversíveis).
- Tela inicial enriquecida com lista de apps compatíveis e resumo "Como funciona".

## [0.7.0] - 2026-12-11
### FEAT-007: Módulos Adobe Photoshop e Adobe Illustrator
- Adicionados `photoshopAdapter.ts` e `illustratorAdapter.ts` completando os 4 aplicativos Adobe no seletor (Premiere Pro, After Effects, Photoshop e Illustrator).
- Cobertura de testes `psAiAdapters.test.ts` (`25/25` testes passando).

## [0.6.0] - 2026-12-11
### FEAT-006: Módulo Adobe After Effects (v24.x+)
- Adicionado `afterEffectsAdapter.ts` com suporte a Workspaces (`ModifiedWorkspaces/`), Atalhos (`aeks/`), User Presets (`.ffx`), `Scripts/ScriptUI Panels/` e Prefs.
- Suporte a perfil `Default` em `scanner.ts` para aplicativos Adobe que não usam subpastas `Profile-*`.

## [0.5.0] - 2026-12-11
### FEAT-005: Incrementos CEP/UXP, Associação .maebackup e Empacotamento
- `systemTools.ts`: ativação de `PlayerDebugMode` (`CSXS.11`/`CSXS.12`) no Windows/macOS e detecção de `UnifiedPluginInstallerAgent` (UPIA).
- `RestorePage.tsx`: checkbox `Ativar PlayerDebugMode` e exportação do checklist de plugins nativos/UXP em `.md`.
- Empacotamento e CI/CD: `electron-builder.yml` (`.exe` NSIS/Portable + `.dmg` universal + associação `.maebackup`) e `.github/workflows/build.yml`.

## [0.4.0] - 2026-12-11
### FEAT-004: Restauração Segura (Dry-Run, Mesclar) e Rollback em 1 Clique
- `restoreEngine.ts`: leitura e validação de `.maebackup` via `yauzl` (com proteção contra *Zip Slip*) e pasta aberta com verificação integral de SHA-256.
- Preview **Dry-Run** (`buildRestorePlan`), restauração em modo **Mesclar** / **Substituir**, conversão `.kys` (`_original/`) e injeção segura de Label Colors.
- Auto-Snapshot em `<userData>/rollbacks/` e **Rollback em 1 clique** nas telas `RestorePage` e `RollbackPage`.

## [0.3.0] - 2026-12-11
### FEAT-003: Conversores Cross-OS (.kys, Label Colors) e ProcessGuard
- `kysConverter.ts`: conversão bidirecional XML de atalhos `.kys` (`Ctrl ↔ Cmd`), validação XML e detecção de conflitos macOS (`Cmd+H`, `Cmd+Q`, `Cmd+Tab`).
- `prefsExtractor.ts`: extração e injeção segura apenas de `BE.Prefs.LabelColors.*` e `BE.Prefs.LabelNames.*`.
- `systemTools.ts`: `ProcessGuard` para detectar Adobe Premiere Pro e Adobe Media Encoder em execução (Windows/macOS) + exposição via `window.maeApi`.

## [0.2.0] - 2026-12-11
### FEAT-002: Motor de Exportação de Backup (Pasta Aberta e .maebackup)
- Implementação de `backupEngine.ts` com coleta filtrada, cálculo de checksums SHA-256, geração de `manifest.json` e `REPORT.md`, e inventário de plugins nativos/UXP.
- Suporte a exportação em **pasta aberta** e **arquivo único `.maebackup`** (ZIP streaming via `archiver`).
- Integração IPC com progresso em tempo real e controles de exportação na `BackupScanPage`.

## [0.1.0] - 2026-12-11
### FEAT-001: Estrutura Base Modular (MAe) e Descoberta do Premiere Pro
- Inicialização do aplicativo Electron + React + TypeScript + Tailwind CSS + Vitest em `app/` com isolamento seguro (`contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`).
- Arquitetura modular por adaptador (`appRegistry.ts` + `AdobeAppAdapter`) preparada para múltiplos apps Adobe, iniciando com `premiereAdapter.ts` (v24.x, v25.x, v26.x+).
- Motor de descoberta (`pathRegistry.ts` + `scanner.ts`) com filtro de arquivos lixo do SO, leitura de `CSXS/manifest.xml` e detecção de binários nativos em extensões CEP.
- Interface Adobe Spectrum Dark (`TopBar`, `HomePage`, `BackupScanPage`, `CategoryCheckCard`) com seleção manual de pasta, checklist granular e alternância `PT-BR` / `EN-US`.
