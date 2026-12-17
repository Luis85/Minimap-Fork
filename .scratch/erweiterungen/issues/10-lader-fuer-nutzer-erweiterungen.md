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
