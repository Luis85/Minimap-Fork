/**
 * Pakete, die globale Typen mitbringen und die nur ein Teil der Oberfläche oder ihrer Tests importiert. Die Typprüfung läuft in
 * Teilen (testarchitektur/111); über diese Datei lädt sie jeder Teil, damit alle unter denselben globalen Typen prüfen. Fehlt
 * hier eines, meldet der Lauf es (`scripts/lib/global-types.mjs`).
 */
/// <reference types="node" />
import 'vue'
import 'pinia'
import '@nuxt/ui'
import '@xterm/xterm'
import '@xterm/addon-fit'
import '@xterm/addon-web-links'
import '@xyflow/vue'
import '@xmldom/xmldom'
import 'vite'
import 'vitest'
