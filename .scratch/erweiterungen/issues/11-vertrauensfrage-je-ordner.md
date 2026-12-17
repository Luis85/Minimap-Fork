# 11: Vertrauensfrage je Ordner mit Inhalts-Hash

**What to build:** Fragt vor dem ersten Start von Erweiterungen aus einem Repository nach Vertrauen für den Ordner, bindet die Antwort an einen Hash über Manifest und Bündel und fragt nach jeder Änderung erneut (Q7).

**Type:** task

**Blocked by:** 06, 10

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), [Architektur](../specs/architektur.md).

## Abnahmekriterien

- [ ] Ohne Vertrauen läuft kein Code einer Repository-Erweiterung; ihr Status lautet „nicht vertraut“.
- [ ] Ändert sich Manifest oder Bündel einer vertrauten Erweiterung, startet sie nicht, bis erneut vertraut wurde.
- [ ] Vertrauen ist je Umgebung gespeichert und lässt sich in den Einstellungen zurücknehmen.
- [ ] Dialog nach dem Clickdummy aus 06, ruhig, Tastatur vollständig; E2E deckt Erstfrage und erneute Frage ab.

## Comments

2026-12-17 (Orchestrator): Clickdummy 06 abgenommen. Entwurf `ExtensionTrustDialog.vue` zieht unverändert nach `src/`; dazu eine kurze Zeile zum Risiko, nur wenn eine Erweiterung Node braucht.

2026-12-17 (Orchestrator): Hinweis aus 07: `ExtensionTrustDialog.vue` liegt noch im Clickdummy und liest `t.extensions.trustDialog`; die Zeile zum Risiko fehlt im Katalog. `SettingsExtensions` sendet `trust`/`revokeTrust`, `SettingsExtensionsGroup.vue` verbindet sie noch nicht (Vorbild `.scratch/erweiterungen/prototype/einstellungen/daten.ts`).

2026-12-17 (Orchestrator): Hinweis aus 09: Der Hash sollte `.minimap/extensions/` abdecken; `files.update` sperrt den Ordner schon (auch `.minimap/extension-settings/`).

2026-12-17 (Orchestrator): Hinweise aus 10: Die Liste zeigt den Vertrauensknopf, noch nicht verdrahtet. Nach dem Vertrauen müssen Ordner-Erweiterungen in die Ready-Map des Laders (src/main/ipc/plugins/user-extensions.ts) und ins Protokoll `minimap-extension:`; dafür braucht es eine Zuordnung je Umgebung, weil URLs nur die ID tragen. Ordner, die Symlinks sind, werden übersprungen.
