---
stage: build
---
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

2026-12-17 (Orchestrator): gebaut in Welle 18 (Lauf PR #49), Prüfung am Ende. Commits 9c80304fb, 382a310dd, ddc4c6bd3, d223960cf, e72d0e486, 47c2c270e, ee1a77421, 216e9ab0d. SHA-256 über jede Datei in `.minimap/extensions/<id>/`, Vertrauen in `userData/extension-trust.json` je Umgebung, Scope je Umgebung im Protokoll (`<id>.<scope>`), Byte-Hash-Prüfung beim Ausliefern (TOCTOU → 404), Vertrag trust/revoke-trust nur für Fenster. Dialog aus dem Clickdummy per git mv, Risiko-Zeile nur bei Node. check:fast: Vitest 10007 grün; Typen grün, oxlint einzeln grün; quality:change und fallow-Grenzen ohne neuen Befund; Clickdummy baut. E2E-Journey `16-minimap-einstellen/erweiterungen-vertrauen` geschrieben, läuft in der Prüfung am Ende. Nebenbei behoben: Fixture-Bündel `zaehler/dist/renderer.js` fehlte wegen .gitignore (Test aus 10 war in frischen Checkouts rot). Setzungen des Schreibers: neuer Text `trustFailed`, Risiko-Zeile in Du-Form, Grenze 2000 Dateien → „lädt nicht“.
