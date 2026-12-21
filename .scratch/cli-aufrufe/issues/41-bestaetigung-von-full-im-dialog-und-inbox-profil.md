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

- 2026-12-21 (Umsetzung, Writer): Dialog „Neue Session“: ein Start im Terminal, dessen Anfrage `bypassPermissions` (Profil `full`) mitgibt, zeigt in der Knopfleiste an Stelle von „Abbrechen“ und „Starten“ die Komponente aus 40 (`FullConfirmation`, Gruppe „Alles erlauben“, Zustand „Bestätigung offen“, Fokus auf „Bestätigen“); erst „Bestätigen“ prüft wie „Starten“ erneut und startet, bei jedem Start, nichts gemerkt. „Abbrechen“, Strg+Enter und ein Wechsel von Art, Anbieter, Modus oder Berechtigung starten nichts und verwerfen die offene Frage; auch mit eingeklappten Optionen eines Tickets. Die Entscheidung hängt an der Anfrage selbst (`confirmsStart` in `sessions/new-session-options.ts` über `confirmsProfile`, das jetzt `bypass` und `full` kennt), so fragt eine stehengebliebene Wahl des anderen Anbieters, im Chat oder direkt nicht. Nach der Vorgabe der Abbildung (Spec, Q16: `full` → `auto` bei `agy -i`) fragt auch Gemini mit „Automatisch“, unter diesem Namen; über die Nennung von `bypassPermissions` im Ticket hinaus. Inbox: „Speichern“ mit `full` zeigt dieselbe Komponente in der Fußleiste, bei jedem Speichern, auch wenn das Profil schon `full` hatte; nach „Bestätigen“ folgen wie bisher Vorschau und Freigabe der Rechte („Erlauben“ fragt nicht noch einmal nach `full`); Abbrechen, ein erneutes Enter und jede Änderung an den Feldern schreiben nichts; ein Postfach fragt nicht (`confirmsSave` in `agent-inbox/profiles.ts`), `profile-writer.ts` schreibt es weiter `read-only`. Die Fußleiste des Profileditors steht jetzt in `InboxProfileActions.vue` (Komplexität der Vorlage); `FullConfirmation` bekam `autofocus`, damit beide Knopfleisten den Fokus ohne eigenen Beobachter setzen. Tests: `use-new-session-submit.node.test.ts`, `use-new-session-start.node.test.ts`, `NewSessionDialog.full.test.ts`, `use-inbox-profile-editor.node.test.ts`, `InboxProfileDialogs.test.ts`, `profile-writer.test.ts` (die zwei neuen Fälle des Profilschreibers waren schon grün: `full` ohne Freigabe ändert die Datei nicht, Postfach mit `full` bleibt `read-only`). Hinweise: Das erneute Speichern eines Profils, das schon `full` hat, ohne weitere Ausweitung der Rechte, schützt nur die Oberfläche; der Hauptprozess verlangt dafür keine Freigabe (`widerRights`), absichtlich unverändert, sonst fragte die Oberfläche zweimal. „Standard“ in der Berechtigung fragt nicht, auch wenn Claudes eigene Vorgabe `bypassPermissions` ist: Minimap gibt dann keinen Schalter mit. Esc schließt den Dialog „Neue Session“ auch bei offener Frage (startet nichts). Der Schnellstart nimmt die gemerkte Wahl ohne Dialog: `bypassPermissions` merkt Minimap nie (`new-session-choices.ts`), Geminis `auto` aber schon; ob der Schnellstart dann fragen soll, ist offen. Die Frage aus 40 (ein nach dem Neustart wiederhergestellter Entwurf des nativen Chats mit `bypass` wirkt ohne neue Bestätigung) deckt dieses Ticket nicht ab, sie gehört zum nativen Chat; offen. Offen auch: Live-Prüfung bei 1280 und 1030 px und die Impeccable-Kritik (Kriterien 3 und 4).
