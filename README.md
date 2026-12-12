<div align="center">
  <img src=".github/assets/icon.png" alt="MyAdobeEverywhere (MAe) Icon" width="96" />
  <h1>MyAdobeEverywhere (MAe)</h1>
  <p>
    <strong>Leve suas configurações Adobe para qualquer computador — 100% offline, seguro e entre Windows e macOS.</strong><br />
    <sub>Take your Adobe setup anywhere — locally, safely, and across Windows &amp; macOS.</sub>
  </p>
  <p>
    <a href="#português-pt-br">Português (PT-BR)</a> · <a href="#english">English</a>
  </p>
</div>

<p align="center">
  <img src=".github/assets/home-preview-pt.jpg" alt="MyAdobeEverywhere (MAe) — Tela Inicial (PT-BR)" width="820" />
</p>

---

## Português (PT-BR)

Trocar de computador, alternar entre um MacBook e um PC Windows ou formatar a máquina não deveria significar perder horas reconfigurando atalhos, workspaces e presets do zero.

O **MyAdobeEverywhere (MAe)** reúne todas as suas personalizações da suíte Adobe em um backup portátil sob o seu controle — sem enviar nada para a internet, sem login e com travas de segurança antes de alterar qualquer arquivo.

### Apps Compatíveis

| Aplicativo | O que você leva com você |
| --- | --- |
| **Adobe Premiere Pro** (v24.x, v25.x, v26.x+) | Atalhos de teclado (`.kys`), workspaces, presets, Label Colors & Names, scripts e extensões CEP |
| **Adobe After Effects** (v24.x+) | Workspaces (`ModifiedWorkspaces`), atalhos (`aeks`), User Presets (`.ffx`), `ScriptUI Panels` e prefs |
| **Adobe Photoshop** | Workspaces, atalhos, presets, scripts e preferências |
| **Adobe Illustrator** | Workspaces, atalhos, presets, scripts e preferências |

### Pensado para Ser Simples e Seguro

- **Escolha Só o Que Importa:** O scanner detecta automaticamente suas versões e perfis (`Profile-*` ou `Default`), ignora arquivos lixo do sistema e mostra um checklist claro para você salvar apenas o que precisa.
- **Arquivo Único ou Pasta Aberta:** Exporte em um único arquivo `.maebackup` (abre com dois cliques!) ou em pasta aberta — com verificação SHA-256 e um relatório `REPORT.md`. Precisa salvar tudo de uma vez? Use a **exportação em lote** para todos os apps detectados.
- **Migração Windows ↔ macOS Sem Dor de Cabeça:**
  - Converte automaticamente atalhos `.kys` do Premiere Pro entre `Ctrl` e `Cmd`, valida o XML e avisa sobre conflitos com atalhos do macOS (`Cmd+H`, `Cmd+Q`, `Cmd+Tab`), mantendo os arquivos originais intactos em `_original/`.
  - Transfere Label Colors e Label Names do Premiere Pro sem sobrescrever preferências específicas da máquina.
- **Prévia Antes de Aplicar (Dry-Run):** Veja exatamente o que vai mudar antes de confirmar. Escolha **Mesclar** para manter o que já existe ou **Substituir** para aplicar tudo do zero.
- **Desfazer em 1 Clique (Rollback):** Toda restauração cria antes um ponto de restauração local. Não gostou do resultado? Volte ao estado anterior com 1 clique, com limpeza automática de snapshots antigos.
- **Proteção Contra Apps Abertos (`ProcessGuard`):** Verifica se Premiere Pro, Media Encoder, After Effects, Photoshop ou Illustrator estão abertos antes de restaurar.
- **Apoio a Plugins e Extensões:** Identifica binários nativos em extensões CEP, oferece opção para ativar `PlayerDebugMode` (`CSXS.11` / `CSXS.12`) e exporta um checklist `.md` de plugins nativos/UXP (UPIA).
- **No Seu Idioma, No Seu Computador:** Alterne entre `PT-BR` e `EN-US` a qualquer momento. Tudo fica na sua máquina; nada é enviado pela internet.

### Como Funciona

1. **Salve** — Escolha o que levar e gere um backup em arquivo `.maebackup` ou pasta.
2. **Leve** — Copie para um pendrive, rede local ou pasta de nuvem e abra no outro computador.
3. **Restaure** — Veja a prévia das mudanças, confirme e volte a trabalhar (com Rollback em 1 clique se precisar).

### Desenvolvimento

Requer **Node.js 22+**.

```bash
npm install
npm run dev        # Inicia o Electron + Vite em modo de desenvolvimento
npm run typecheck  # Verifica tipos TypeScript
npm test           # Executa os testes unitários com Vitest
npm run build      # Gera os bundles de main, preload e renderer
```

Desenvolvido com Electron, React, TypeScript, Tailwind CSS, `electron-vite`, Vitest e `electron-builder` (`.dmg` universal no macOS, `.exe` NSIS e Portable no Windows).

---

## English

<p align="center">
  <img src=".github/assets/home-preview-en.jpg" alt="MyAdobeEverywhere (MAe) — Home Screen (EN-US)" width="820" />
</p>

Setting up a new workstation, switching between a MacBook and a Windows desktop, or formatting your machine shouldn't mean spending hours rebuilding your shortcuts, workspaces, and presets from scratch.

**MyAdobeEverywhere (MAe)** puts all your Adobe Creative Cloud customizations into a portable backup you own — with zero cloud uploads, zero accounts, and built-in safety nets before anything touches your system.

### Works With

| App | What you can take with you |
| --- | --- |
| **Adobe Premiere Pro** (v24.x, v25.x, v26.x+) | Keyboard shortcuts (`.kys`), workspaces, presets, Label Colors & Names, scripts, CEP extensions |
| **Adobe After Effects** (v24.x+) | Workspaces (`ModifiedWorkspaces`), shortcuts (`aeks`), User Presets (`.ffx`), `ScriptUI Panels`, prefs |
| **Adobe Photoshop** | Workspaces, shortcuts, presets, actions/scripts, and preferences |
| **Adobe Illustrator** | Workspaces, shortcuts, presets, scripts, and preferences |

### What Makes It Easy & Safe

- **Pick Only What You Need:** Automatic scan finds your installed Adobe versions and profiles (`Profile-*` or `Default`), skips OS junk files, and gives you a clear checklist so you never copy clutter.
- **One File or Open Folder:** Save everything into a single `.maebackup` file (double-click to open!) or an open folder — complete with SHA-256 integrity checks and a human-readable `REPORT.md`. Want to back up every Adobe app at once? Use **Batch Export**.
- **Seamless Windows ↔ macOS Migration:**
  - Automatically converts Premiere Pro `.kys` shortcuts between `Ctrl` and `Cmd`, validates XML, and warns you about macOS system conflicts (`Cmd+H`, `Cmd+Q`, `Cmd+Tab`), while keeping your originals safe in `_original/`.
  - Transfers Premiere Pro Label Colors and Label Names cleanly without overwriting machine-specific settings.
- **Preview Before You Apply (Dry-Run):** See every file that will be added or updated before confirming. Choose **Merge** to keep existing items or **Replace** for a clean slate.
- **1-Click Undo (Rollback):** Every restore automatically saves a local snapshot first. Changed your mind? Roll back in one click, with automatic cleanup for older snapshots.
- **Won't Break Open Apps:** `ProcessGuard` checks if Premiere Pro, Media Encoder, After Effects, Photoshop, or Illustrator are running before restoring.
- **Plugin & Extension Friendly:** Detects native binaries inside CEP extensions, offers a `PlayerDebugMode` (`CSXS.11` / `CSXS.12`) toggle, and exports a `.md` checklist for native/UXP plugins (UPIA).
- **Your Language, Your Machine:** Switch between `PT-BR` and `EN-US` anytime. Nothing ever leaves your computer.

### How It Works

1. **Save** — Choose what to back up and export to a `.maebackup` file or folder.
2. **Move** — Copy it via USB drive, local network, or your preferred cloud folder to the other computer.
3. **Restore** — Preview the changes, confirm, and get back to work (with 1-click Rollback if needed).

### Development

Requires **Node.js 22+**.

```bash
npm install
npm run dev        # Start Electron + Vite in dev mode
npm run typecheck  # Run TypeScript type checking
npm test           # Run Vitest unit tests
npm run build      # Build main, preload, and renderer bundles
```

Built with Electron, React, TypeScript, Tailwind CSS, `electron-vite`, Vitest, and `electron-builder` (`.dmg` universal on macOS, NSIS & Portable `.exe` on Windows).
