# 41: Bestätigung von `full` im Dialog „Neue Session“ und im Inbox-Profil

**What to build:** Die Bestätigung aus 40 gilt auch im Dialog „Neue Session“ bei jedem Start mit `full` (heute `bypassPermissions` nur mit Warnung, `renderer/src/sessions/new-session-options.ts:67`) und beim Speichern eines Inbox-Agenten mit `full` (Q16).

**Type:** task

**Blocked by:** 40

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Dialog „Neue Session“: ein Start mit `full` fragt an Ort und Stelle nach, bei jedem Start, bevor die Session startet; Abbrechen startet nichts.
  - Prüfung: standard · Komponententest des Dialogs: Start ohne Bestätigung ruft die Fake-API nicht · manual
- [ ] Inbox: Speichern eines Agentenprofils mit `full` fragt an Ort und Stelle nach; ohne Bestätigung bleibt die Datei unverändert; Postfächer bleiben immer `read-only` (`profile-writer.ts:43`).
  - Prüfung: standard · Komponententest des Profileditors und Test von `profile-writer.ts` · manual
- [ ] Dieselbe Komponente wie in 40; Texte nur aus `src/shared/i18n/de/` und `en/`; Status als Wort; kein Dialog des Systems.
  - Prüfung: review · Suche im Code, Impeccable-Kritik ohne Befund dazu · studio
- [ ] Live geprüft bei 1280 und 1030 px.
  - Prüfung: standard · Screenshots im Ticket · studio

## Comments
