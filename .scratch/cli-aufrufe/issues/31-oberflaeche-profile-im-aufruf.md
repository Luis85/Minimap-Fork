# 31: Profile im Teil „Aufruf“ der Einstellungen

**What to build:** Der abgenommene Block „Profile“ als Teil der App, im Teil „Aufruf“ je Anbieter und Weg, mit dem Werkzeugangebot von Ollama lesend im Teil von Ollama; der Dialog „Neue Session“ und `agy -i` bieten Profile statt der Wörter der CLIs (Q16).

**Type:** task

**Blocked by:** 10, 29, 30

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Wie im abgenommenen Clickdummy; Texte nur aus `src/shared/i18n/de/` und `en/`.
  - Prüfung: review · Vergleich mit dem Clickdummy in der App · studio
- [ ] Ändern und Zurücksetzen einer Abbildung ändern die Vorschau sofort; der nächste Chat oder Turn mit dem Profil nimmt genau den gezeigten Aufruf.
  - Prüfung: standard · Komponententest und E2E-Journey mit Fake-CLI · manual
- [ ] Live geprüft bei 1280 und 1030 px.
  - Prüfung: standard · Screenshots im Ticket · studio
- [ ] Keine Rückfrage vor einer Abweichung, die ein Profil lockert; nur die Zeile mit der Folge. Die Bestätigung von `full` bleibt bei der Wahl des Profils (Q36, Q11).
  - Prüfung: standard · Komponententest · manual
- [ ] Die Vorschau im Teil „Aufruf“ bietet die Wahl „Profil“ auf jedem Weg mit Profil-Abbildung (Claude, Codex, `agy`), nicht nur bei Codex; Vorgabe kein Profil, Platzhalter (Q37).
  - Prüfung: standard · Komponententest je Weg · manual
- [ ] Übrige Entscheidungen aus Q41: Modi je Weg als Feld der Abbildung in `src/shared/cli-calls/` und ein Name für `default` im Katalog; feste Profile zugeklappt, einstellbare offen; Ollama nur lesend; beim Bau prüfen, ob die Abweichung je Zeile mit `shell: true` nötig ist und ob `thread/start.sandbox` dem Profil folgt.
  - Prüfung: review · Vergleich mit dem Clickdummy · studio
- [ ] Q42: Die Zeile mit Shell (`shell: true`) und die ohne werden getrennt eingestellt und zurückgesetzt (gespeichert unter `paths.<weg>.profiles.<profil>+shell`); eine vorher gespeicherte Abweichung gilt weiter für beide Zeilen; die Zeile mit Shell zeigt eigenen Wert, Zustand und „Zurücksetzen“; `profileLoosening` misst jede Zeile an ihrer eigenen Vorgabe.
  - Prüfung: standard · Unit- und Komponententest · manual
- [ ] Q43: `thread/start` und `thread/resume` von Codex setzen Sandbox und Freigaben nach dem gewählten Profil; die Prüfung der Rückmeldung erwartet die Werte dieses Profils; die Vorschau zeigt `thread/start` je Profil.
  - Prüfung: standard · Unit-Test und Aufzeichnung unter `fixtures/cli-aufrufe/codex-chat/` · manual

## Comments
- 2026-12-22 (Abnahme Clickdummy, Orchestrator): Clickdummy 30 abgenommen (Q33); Bau erst nach 10 (Q38). Neue Kriterien aus Q36, Q37, Q41 ergänzt; „Wie im abgenommenen Clickdummy“ gilt mit der Änderung Q37 (Wahl „Profil“ auf jedem Weg).
- 2026-12-22 (Umsetzung, Writer): Block „Profile“ aus dem Clickdummy 30 unter den Werten im Teil „Aufruf“ (`ProviderCallProfiles.vue`, Zeile `ProviderCallProfileRow.vue`, Bedienelement `ProviderCallProfileEditor.vue`, reine Logik `renderer/src/settings/profile-view.ts`), direkt eingehängt statt über den Platz `profiles` (die Seite füllt den Platz nicht). Speichern über `useCliCallsStore().setProfileEntry` (ein Wert gleich der Vorgabe setzt zurück), Zurücksetzen je Wert, Profil und „Profile zurücksetzen“ über `profile-entry`/`profile`/`profiles`; Texte unter `cliCalls.view` (de, en). Q36: keine Rückfrage, nur die Zeile mit der Folge (`cliCalls.loosens`). Q37: die Wahl „Profil“ steht jetzt in `ProviderCallPreview.vue` auf jedem Weg mit Abbildung (Vorgabe „–“, Platzhalter); ein anderer Weg beginnt ohne Profil. Q41: Modi je Weg als Feld `modes` am Weg neben `profiles` (`CLAUDE_MODES`, `CLAUDE_BACKGROUND_MODES`, `ANTIGRAVITY_MODES` in `shared/cli-calls/profiles.ts`), Name für `default` unter `cliCalls.view.modes` („Nachfragen“/„Ask“), feste Profile zugeklappt, Ollama nur lesend im Teil „Anbieter › Ollama“ über `previewProfiles(OLLAMA_TABLE, {})`. Q28: `claude.background` fest. Prüfung Shell-Zeile: Eine Abweichung trifft heute beide Zeilen von `approval` (Claude-Chat); eine Abweichung von `tools` oder `disallowed-tools` ändert damit auch die Zeile mit Shell (Bash fällt weg), und ein von Hand gesetztes `permissions-ask` gleich `["Edit","Write"]` nimmt Bash unter Shell aus den Rückfragen, ohne dass `profileLoosening` eine Folge meldet. Empfehlung: je Zeile eigene Abweichung (`shell: true`) oder die Abweichung nur auf die Zeile ohne Shell; Entscheidung offen, nichts geändert. Prüfung `thread/start.sandbox`: `bind` in `adapters/codex/runtime.ts` sendet immer `read-only`/`never` und prüft das Echo streng (`CODEX_THREAD_ANSWER`); je Turn entscheidet `turn/start.sandboxPolicy`. Dem Profil zu folgen hieße, das Echo je Profil zu prüfen und den Thread je Profil zu binden; Empfehlung: fest lassen, nichts geändert. Nicht gebaut: Dialog „Neue Session“ und `agy -i` bieten noch die Wörter der CLIs (kein Kriterium dieses Tickets; Abweichungen auf `claude.terminal`/`antigravity.terminal` wirken beim Start daher noch nicht, siehe 29). Tests: `profile-view.node.test.ts` (9), `ProviderCallProfiles.test.ts` (10), Fall in `profiles.test.ts`. `check:fast -- e68f3c7cd` grün (1851 Dateien, 17324 Tests), `quality:change` ohne Befund, live in der Dev-App angesehen (Fenster 1199 px, nicht 1280/1030), keine E2E-Journey.
