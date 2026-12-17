import { resolve } from 'node:path'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'electron-vite'
import { entryReportPlugin } from './scripts/quality/entry-report.mjs'

/**
 * Die Einstiege des Hauptprozesses: der Kern und der Erweiterungs-Host-Prozess (erweiterungen/12), ein eigenes Bündel
 * `out/main/extension-host.js`, das der Kern als `utilityProcess` startet. Nichts importiert ihn.
 */
export const mainInputs = { 'extension-host': resolve(import.meta.dirname, 'src/extension-host/index.ts') }

export default defineConfig({
  main: {
    build: {
      rollupOptions: { input: { index: resolve(import.meta.dirname, 'src/main/index.ts'), ...mainInputs } }
    }
  },
  // CommonJS, weil ein Preload-Skript in der Sandbox kein ES-Modul sein darf.
  preload: {
    build: {
      // In der Sandbox gibt es kein require für Pakete: Valibot muss mit hinein.
      externalizeDeps: { exclude: ['valibot'] },
      rollupOptions: {
        output: { format: 'cjs', entryFileNames: '[name].cjs' }
      }
    }
  },
  renderer: {
    // Die App erlaubt keine data:-Schriften. Auch die kleinste KaTeX-Schrift bleibt eine lokale Datei.
    build: { minify: 'oxc', assetsInlineLimit: (file) => (/KaTeX_[^/]+\.woff2$/i.test(file) ? false : undefined) },
    // Der Bericht über den Einstieg (scripts/quality/entry-report.mjs) speist das Budget (scripts/quality/entry-budget.mjs); auch für die Arbeits-Threads, die Pakete wie shiki bündeln.
    plugins: [vue(), entryReportPlugin()],
    // Nur der E2E-Build gibt Tests Zugriff auf xterm.js (tests/e2e/build/electron.vite.config.ts).
    define: { __MINIMAP_E2E__: 'false' },
    // Der Arbeits-Thread der Vorschau lädt Sprachen erst bei Bedarf.
    worker: { format: 'es', plugins: () => [entryReportPlugin()] }
  }
})
