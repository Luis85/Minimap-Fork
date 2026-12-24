# 74: Host-Dienste für Nutzer-Erweiterungen: `services` im Manifest, gedeckt vom Vertrauen

**What to build:** Eine Nutzer-Erweiterung nennt ihre Dienste im Manifest (`services`), die Vertrauensfrage zeigt sie, und das Vertrauen des Nutzers deckt sie (E138). Sie fordert einen Dienst auf dieselbe Weise an wie eine Kern-Erweiterung.

**Type:** task

**Blocked by:** 57, 65, 66, 67, 68, 52

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 128, 137, 138

**Anforderungen:** A10

Kein Eintrag der Erlaubnisliste. Offene Frage: API v1 gibt heute jeder Erweiterung die ganze Fläche (`files`, `settings`, `data`, `logger`). Behält ein Manifest ohne `services` diese Fläche, oder muss jede bestehende Erweiterung ihre Dienste nennen? Empfehlung: Ein Manifest ohne `services` behält genau die Fläche von heute, und die Vertrauensfrage nennt sie; neue Dienste (`profile`, `windows`, `platform`, Dialoge, `settings.watch`) gibt es nur über `services`. `loadData`, `saveData`, `log` und `publish` baut 75 (E128).

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] Eine Kern-Erweiterung und eine Nutzer-Erweiterung fordern denselben Dienst auf dieselbe Weise an; ein nicht angeforderter Dienst ist auch im Erweiterungs-Host nicht erreichbar.
  - Prüfung: critical · Test mit beiden Arten von Erweiterung · manual
- [ ] Für beide gleich sind `files`, `profile`, `settings` mit `watch`, `log`, `platform`, `windows` lesend und die Dialoge aus `system`. Nennt ein Manifest `appFiles`, `pty`, `guests` oder `attention`, lädt es nicht; `system.openPath` und `windows.focus` fehlen im Typ (E137).
  - Prüfung: critical · Test je Dienst mit einem Manifest unter `fixtures/`; Typtest · manual
- [ ] Die Vertrauensfrage und die Liste der Erweiterungen nennen die Dienste als Wörter; eine Frage je Dienst gibt es nicht.
  - Prüfung: review · Komponententest; Live-Prüfung (`npm run live`) in beiden Sprachen, kein Hinweissatz · manual
- [ ] Ändern sich die `services` eines Manifests, ändert sich der Inhalts-Hash, und die Vertrauensfrage kommt erneut; bis dahin läuft die Erweiterung nicht.
  - Prüfung: critical · Test: Manifest ändern, Erweiterung startet erst nach neuem Vertrauen · manual
- [ ] `files` erreicht für eine Nutzer-Erweiterung nur die Umgebung, ihre Worktrees und die Antwort eines Dialogs; die Gurte von heute (gesperrte Pfade, nur Text) bleiben.
  - Prüfung: critical · Test je Wurzel und je Gurt · manual
- [ ] Die generierten Typen von `packages/extension-api`, `docs/erweiterungs-api.md` und `docs/breaking-changes.md` sind nachgezogen.
  - Prüfung: standard · Regeltest der generierten Typen; Dokumente im Diff · manual

## Comments
