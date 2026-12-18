# 09: Inbox-Fläche in die Gruppe umziehen

**What to build:** Der Abschnitt „MCP und Verbindungen“ der Inbox-Einstellungen (`InboxConnections.vue`) zieht als zugeklappter Abschnitt *Ohne laufende App (stdio)* in die Gruppe „MCP-Server“; die Inbox-Einstellungen behalten einen Verweis dorthin.

**Type:** task

**Blocked by:** 07

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Q12, Q14, Q19.

## Abnahmekriterien

- [ ] `InboxConnections.vue` steht als Abschnitt *Ohne laufende App (stdio)* zuletzt in der Gruppe „MCP-Server“, ab Werk zugeklappt; Kopieren und Prüfen (`src/main/ipc/routes/inbox-access.ts`) arbeiten wie bisher.
  - Prüfung: standard · Bestehende Tests von `InboxConnections` und `inbox-access` bleiben grün; Komponententest für zugeklappt · manual
- [ ] Der Abschnitt `mcp` in `InboxSettings.vue` zeigt statt der Fläche einen Verweis, der die Seite Einstellungen bei der Gruppe „MCP-Server“ öffnet.
  - Prüfung: standard · Komponententest des Verweises · manual
- [ ] Der stdio-Eintrag (`inbox --environment <ordner>`) bleibt nur zum Kopieren; er wird nie in eine Projektdatei geschrieben (Q12).
  - Prüfung: review · Review: kein Schreibweg für stdio-Einträge · manual
- [ ] E2E-Journeys der Inbox, die die Fläche benutzen, folgen dem neuen Ort.
  - Prüfung: standard · Betroffene Journeys grün · manual

## Comments

- 2026-12-18: Clickdummy abgenommen (02). Nur die MCP-Konfiguration (Kopieren, Prüfen) zieht um, die Liste „Zugriffe“ bleibt in den Inbox-Einstellungen (Q28). `InboxConnections.vue` rendert heute immer `InboxCommunicationSettings connections-only` mit und braucht eine Trennung.
