---
stage: build
---
# 10: Lader für Nutzer-Erweiterungen: Orte, Vorrang, Renderer-Teile

**What to build:** Lädt Erweiterungen aus den Nutzerdaten und aus `.minimap/extensions/` des Ordners, mit Vorrang und Manifestprüfung, und setzt ihre Renderer-Teile mit gemeinsamem `vue`, `pinia` und API in die Behälter des Hosts.

**Type:** task

**Blocked by:** 09

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), [Architektur](../specs/architektur.md).

## Abnahmekriterien

- [ ] Orte und Vorrang nach Q16: Kern-IDs reserviert, Nutzerdaten schlagen Repository; Test mit Fixtures.
- [ ] Ungültiges Manifest oder zu alte `minAppVersion`: Erweiterung als fehlgeschlagen mit Grund, Rest der App läuft.
- [ ] Renderer-Bündel laden unter der CSP des Fensters über ein eigenes Protokoll; der Renderer bleibt abgeschottet (`sandbox`, kein Node); gemeinsame Bibliotheken kommen vom Host (Q14).
- [ ] Eine Beispiel-Erweiterung aus 09 erscheint mit Seite, Befehl und Einstellung; ihr Code startet erst beim ersten Gebrauch.
- [ ] Code aus dem Repository startet nur mit Vertrauen (bis 11 fertig ist: gar nicht).

## Comments

2026-12-17 (Orchestrator): Hinweis aus 07: Nutzer-Erweiterungen brauchen einen Weg vom Hauptprozess in die Liste (z. B. `extensions.list` plus Ereignis), ihre Einträge kommen zu `coreEntries`; `origins` in `use-extension-list.ts` auf alle drei Orte erweitern; `disabledPlugins` taugt für Nutzer-ids; Fehlschläge setzen `FailureReason` (src/shared/plugins/failure.ts).

2026-12-17 (Orchestrator): Hinweise aus 09: `readManifest` (src/shared/extension-api/manifest.ts) und `lazyExtension` nutzen; Kontext über `createExtensionApi(client, {id, settings: manifest.settings})`. Offen für 10: reservierte IDs, Vergleich mit `minAppVersion`, Tastenkürzel im Manifest.

2026-12-17 (Orchestrator): gebaut in Welle 17 (Lauf PR #49), Prüfung am Ende. Commits a6b862c2d, 020a5d32e, 9fb465dc1, a6ca5bee7, 49b60aa89. Orte und Vorrang (Nutzerdaten gewinnen), reservierte IDs (Kern-IDs, `host`), `minAppVersion` mit Semver, Protokoll `minimap-extension:` unter der CSP (`script-src 'self' minimap-extension:`), gemeinsame Module vue/pinia/API vom Host, Seiten `<id>.<seite>`, Befehle in der Suche, Einstellungen aus dem Manifest, Vertrag `user-extensions.list`. check:fast: Vitest 16081 grün; tsc, vue-tsc, oxlint einzeln grün; quality:change und fallow-Grenzen ohne Befund. Angepasste Erwartungen: Schemata in einem Aufruf (windows), compose, app-protocol/csp, SettingsExtensionsGroup (drei Abschnitte). Nicht im echten Fenster geprüft: Laden eines Moduls über das Schema in Electron (E2E am Ende). Abweichungen: keine Kürzel im Manifest, keine E2E-Journey (Ticket verlangt keine).
