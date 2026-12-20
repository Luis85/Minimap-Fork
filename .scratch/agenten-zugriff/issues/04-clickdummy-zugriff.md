# 04: Clickdummy: Rückfrage, Anzeige und Widerruf des Zugriffs

**What to build:** Ein Clickdummy der Rückfrage „Zugriff erteilen“, der Anzeige als Wort in der Statusleiste, der Liste mit „Beenden“ und des Vorschlags statt Wechsel der Ansicht (E5).

**Type:** prototype

**Blocked by:** 01

**Status:** ready-for-human — Abnahme durch den Nutzer

## Abnahmekriterien

- [ ] Clickdummy unter `prototype/zugriff/` aus den echten Komponenten: Rückfrage mit Client, Stufe und Frist; Statusleiste („sieht mit“, „steuert“); Liste mit Beenden; Vorschlag einer Aktion.
  - Prüfung: standard · Alle vier Zustände erreichbar · studio
- [ ] Kein erklärender Hinweistext, Status immer als Wort, kein Blinken.
  - Prüfung: review · Impeccable-Kritik ohne Befund dazu · studio
- [ ] Der Nutzer hat den Clickdummy abgenommen; Abweichungen stehen in der Spec.
  - Prüfung: critical · Abnahme des Nutzers im Ticket vermerkt · manual

## Comments

- 2026-12-20 Clickdummy gebaut (Werkbank): [`prototype/zugriff/`](../prototype/zugriff/README.md), echtes Fenster (`App.vue`) mit fünf Entwürfen: Anfrage „Zugriff erteilen“ unten rechts (Aufrufer, Ordner, Zeit des Verbindens, Stufe, Frist 15 Min./1 Std./Bis zum Beenden, Erteilen/Ablehnen; eine Anfrage zur Zeit mit „1 von n“), Wort in der Statusleiste („Codex sieht mit“, „Minimap steuert +2“, „Codex fragt an“), Liste mit „Beenden“ und „Alle beenden“, Abschnitt *Zugriff* in Einstellungen › MCP-Server (Aktiv, Vorab erteilt je Minimap-Agent und Client), Vorschlag „Codex möchte öffnen: Feature Backlog“ mit „Öffnen“ bei Fokus im Composer. Zustände `#anfrage`, `#status`, `#liste`, `#einstellungen`, `#vorschlag`, `#kein-zugriff`; Randfälle mehrere Anfragen, lange Namen, Rahmen beim Steuern; Lastdaten zwölf Zugriffe. Statisch: `npm run clickdummy:build -- agenten-zugriff/zugriff` schreibt `prototype/zugriff/dist/clickdummy.html` (nicht im Repo, rund 27 MB). `impeccable detect` ohne Befund; Abnahme durch den Nutzer steht aus.
