/**
 * Beispiele von Definitionen für die Tests der Einstellungsschicht (app-rahmen/117, 118), je Art eine, dazu die Fälle
 * mit Rechten. Die Titel sind vorhandene Texte des Katalogs und sagen nichts über echte Einstellungen.
 */
import { defineSettings } from '@src/shared/setting-definitions/core'

export const exampleSettings = defineSettings({
  'core.exampleToggle': {
    kind: 'toggle',
    scope: 'app',
    default: true,
    title: 'settingsPage.ribbon',
    keywords: 'menu.file.autoSave',
    description: 'settingsPage.contextHints'
  },
  'core.exampleText': {
    kind: 'text',
    scope: 'app',
    default: null,
    nullable: true,
    minLength: 1,
    title: 'menu.file.autoSave'
  },
  'core.exampleMultiline': { kind: 'multiline', scope: 'app', default: '', maxLength: 20, title: 'menu.file.autoSave' },
  'core.exampleNumber': {
    kind: 'number',
    scope: 'app',
    default: 4100,
    integer: true,
    min: 1024,
    max: 65535,
    title: 'menu.file.autoSave',
    visible: { when: { key: 'core.exampleToggle', equals: true } },
    locked: { when: { key: 'core.exampleChoice', equals: 'quit' } }
  },
  'core.exampleSlider': {
    kind: 'slider',
    scope: 'app',
    default: 15,
    min: 13,
    max: 22,
    step: 1,
    title: 'menu.file.autoSave'
  },
  'core.exampleChoice': {
    kind: 'choice',
    scope: 'app',
    default: 'tray',
    options: [
      { value: 'tray', title: 'settingsPage.closeChoices.tray' },
      { value: 'quit', title: 'settingsPage.closeChoices.quit' }
    ],
    title: 'settingsPage.closeWindow'
  },
  'core.exampleFile': { kind: 'file', scope: 'app', default: null, nullable: true, title: 'menu.file.autoSave' },
  'core.exampleFolder': { kind: 'folder', scope: 'folder', default: 'docs', title: 'menu.file.autoSave' },
  'core.exampleColor': { kind: 'color', scope: 'app', default: '#336699', title: 'menu.file.autoSave' },
  'core.exampleSecret': { kind: 'secret', scope: 'app', title: 'menu.file.autoSave' },
  'core.exampleLocalSecret': { kind: 'secret', scope: 'folder', local: true, title: 'menu.file.autoSave' },
  'core.exampleGroup': {
    kind: 'group',
    scope: 'app',
    default: { enabled: true, days: 30 },
    fields: {
      enabled: { kind: 'toggle', title: 'settingsPage.ribbon' },
      days: { kind: 'number', integer: true, min: 1, title: 'menu.file.autoSave' },
      note: { kind: 'text', optional: true, title: 'menu.file.autoSave' }
    },
    title: 'menu.file.autoSave'
  },
  'core.examplePage': {
    kind: 'page',
    scope: 'app',
    default: { wide: false },
    fields: { wide: { kind: 'toggle', title: 'settingsPage.ribbon' } },
    title: 'menu.file.autoSave'
  },
  'core.exampleList': {
    kind: 'list',
    scope: 'folder',
    default: ['board'],
    item: {
      kind: 'choice',
      options: [{ value: 'board' }, { value: 'files' }],
      other: { kind: 'text', pattern: '^[a-z]+\\.[a-z]+$' }
    },
    title: 'settingsPage.ribbon'
  },
  'core.exampleThresholds': {
    kind: 'list',
    scope: 'app',
    default: [70, 85, 95],
    item: { kind: 'number', integer: true, min: 1, max: 99 },
    minItems: 3,
    maxItems: 3,
    ascending: true,
    title: 'settingsPage.contextHints'
  },
  'core.exampleNamed': {
    kind: 'list',
    scope: 'app',
    default: {},
    keys: { maxLength: 40 },
    item: { kind: 'number', integer: true, min: 1 },
    title: 'menu.file.autoSave'
  },
  'core.exampleLocal': { kind: 'text', scope: 'folder', local: true, default: 'none', title: 'menu.file.autoSave' },
  // Die Vorgabe ist nicht der strengste Wert, wie bei den Schaltern der MCP-Server (E133).
  'core.exampleServer': {
    kind: 'toggle',
    scope: 'app',
    default: true,
    rights: true,
    strictest: false,
    title: 'menu.file.autoSave'
  },
  'core.exampleAccess': {
    kind: 'list',
    scope: 'folder',
    local: true,
    default: { everyone: 'see' },
    rights: true,
    strictest: {},
    keys: {},
    item: { kind: 'choice', options: [{ value: 'off' }, { value: 'see' }] },
    title: 'menu.file.autoSave'
  }
})
