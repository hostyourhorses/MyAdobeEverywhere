# MyAdobeEverywhere (MAe)

**Local-first backup and cross-OS migration (Windows ↔ macOS) for your Adobe Creative Cloud settings.**

[English](#english) · [Português (PT-BR)](#português-pt-br)

---

## English

**MyAdobeEverywhere (MAe)** lets you back up, inspect, and migrate your custom Adobe workflows between computers—Windows or macOS—without uploading anything to the cloud. Everything runs 100% locally on your machine.

### Supported Apps

- **Adobe Premiere Pro** (v24.x, v25.x, v26.x+)
- **Adobe After Effects** (v24.x+)
- **Adobe Photoshop**
- **Adobe Illustrator**

### Key Features

- **Granular Discovery & Checklist:** Automatically detects installed versions and user profiles (`Profile-*` or `Default`), filters OS junk files, and lets you choose exactly what to back up (shortcuts, workspaces, presets, scripts, CEP extensions, and label colors).
- **Flexible Export (`.maebackup` or Open Folder):** Export as a single `.maebackup` archive (streaming ZIP) or an open folder, complete with SHA-256 checksums, `manifest.json`, and a readable `REPORT.md`. Supports **batch export** for all detected Adobe apps at once.
- **Cross-OS Conversion (Windows ↔ macOS):**
  - Bidirectional XML conversion for `.kys` keyboard shortcuts (`Ctrl ↔ Cmd`) with XML validation, macOS system conflict detection (`Cmd+H`, `Cmd+Q`, `Cmd+Tab`), and preservation of original files in `_original/`.
  - Safe extraction and injection of Premiere Pro `BE.Prefs.LabelColors.*` and `BE.Prefs.LabelNames.*` without overwriting machine-specific preferences.
- **Safe Restore with Dry-Run & 1-Click Rollback:**
  - Preview every file change (**Dry-Run**) before applying.
  - Choose between **Merge** or **Replace** modes.
  - Automatic pre-restore snapshot saved locally with **1-click Rollback** and configurable retention cleanup.
- **ProcessGuard:** Detects running Adobe processes (Premiere Pro, Media Encoder, After Effects, Photoshop, Illustrator) before restoring to prevent file locks or corruption.
- **CEP / UXP Helpers:** Detects native binaries inside CEP extensions, offers a `PlayerDebugMode` (`CSXS.11` / `CSXS.12`) toggle, and exports a `.md` checklist for native/UXP plugins (UPIA).
- **OS Integration & Bilingual UI:** Native `.maebackup` file association and instant `EN-US` / `PT-BR` language switching.

### Development

Requires **Node.js 22+**.

```bash
npm install
npm run dev        # Start Electron + Vite in dev mode
npm run typecheck  # Run TypeScript type checking
npm test           # Run Vitest unit tests
npm run build      # Build main, preload, and renderer bundles
```

### Tech Stack

- Electron · React · TypeScript · Tailwind CSS · `electron-vite` · Vitest · `electron-builder` (`.dmg` universal on macOS, NSIS & Portable `.exe` on Windows)

---

## Português (PT-BR)

O **MyAdobeEverywhere (MAe)** permite fazer backup, inspecionar e migrar suas configurações personalizadas da suíte Adobe entre computadores — Windows ou macOS — sem enviar nada para a internet. Tudo roda 100% localmente na sua máquina.

### Aplicativos Compatíveis

- **Adobe Premiere Pro** (v24.x, v25.x, v26.x+)
- **Adobe After Effects** (v24.x+)
- **Adobe Photoshop**
- **Adobe Illustrator**

### Recursos Principais

- **Descoberta e Checklist Granular:** Detecta automaticamente versões instaladas e perfis de usuário (`Profile-*` ou `Default`), filtra arquivos temporários do sistema e permite escolher exatamente o que salvar (atalhos, workspaces, presets, scripts, extensões CEP e Label Colors).
- **Exportação Flexível (`.maebackup` ou Pasta Aberta):** Exporte em um único arquivo `.maebackup` (ZIP em streaming) ou em pasta aberta, com verificação de integridade SHA-256, `manifest.json` e relatório `REPORT.md`. Inclui **exportação em lote** para todos os apps detectados de uma só vez.
- **Conversão Cross-OS (Windows ↔ macOS):**
  - Conversão XML bidirecional de atalhos `.kys` (`Ctrl ↔ Cmd`) com validação XML, detecção de conflitos com atalhos do macOS (`Cmd+H`, `Cmd+Q`, `Cmd+Tab`) e preservação dos originais em `_original/`.
  - Extração e injeção segura de `BE.Prefs.LabelColors.*` e `BE.Prefs.LabelNames.*` sem sobrescrever preferências específicas da máquina.
- **Restauração Segura com Prévia (Dry-Run) e Rollback em 1 Clique:**
  - Visualize todas as alterações (**Dry-Run**) antes de aplicar.
  - Escolha entre os modos **Mesclar** ou **Substituir**.
  - Snapshot automático antes de cada restauração, com **Rollback em 1 clique** e controle de retenção de espaço.
- **ProcessGuard:** Detecta processos Adobe em execução (Premiere Pro, Media Encoder, After Effects, Photoshop, Illustrator) antes de restaurar para evitar conflitos de arquivo.
- **Suporte a Extensões CEP / UXP:** Identifica binários nativos em extensões CEP, permite ativar `PlayerDebugMode` (`CSXS.11` / `CSXS.12`) e exporta um checklist `.md` para plugins nativos/UXP (UPIA).
- **Integração com o SO e Interface Bilíngue:** Associação nativa de arquivos `.maebackup` e alternância instantânea entre `PT-BR` e `EN-US`.

### Desenvolvimento

Requer **Node.js 22+**.

```bash
npm install
npm run dev        # Inicia o Electron + Vite em modo de desenvolvimento
npm run typecheck  # Verifica tipos TypeScript
npm test           # Executa os testes unitários com Vitest
npm run build      # Gera os bundles de main, preload e renderer
```

### Stack Técnica

- Electron · React · TypeScript · Tailwind CSS · `electron-vite` · Vitest · `electron-builder` (`.dmg` universal no macOS, `.exe` NSIS e Portable no Windows)
