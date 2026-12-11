# Changelog

## [0.1.0] - 2026-12-11
### FEAT-001: Estrutura Base Modular (MAe) e Descoberta do Premiere Pro
- Inicialização do aplicativo Electron + React + TypeScript + Tailwind CSS + Vitest em `app/` com isolamento seguro (`contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`).
- Arquitetura modular por adaptador (`appRegistry.ts` + `AdobeAppAdapter`) preparada para múltiplos apps Adobe, iniciando com `premiereAdapter.ts` (v24.x, v25.x, v26.x+).
- Motor de descoberta (`pathRegistry.ts` + `scanner.ts`) com filtro de arquivos lixo do SO, leitura de `CSXS/manifest.xml` e detecção de binários nativos em extensões CEP.
- Interface Adobe Spectrum Dark (`TopBar`, `HomePage`, `BackupScanPage`, `CategoryCheckCard`) com seleção manual de pasta, checklist granular e alternância `PT-BR` / `EN-US`.
