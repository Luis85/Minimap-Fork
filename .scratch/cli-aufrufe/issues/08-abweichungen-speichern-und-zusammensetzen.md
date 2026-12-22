# 08: Abweichungen speichern, zusammensetzen und zurücksetzen, mit `claudeSafeMode`

**What to build:** Abweichungen der Richtlinienwerte, Zusatzargumente und Zusatzvariablen je Weg in `userData/cli-calls.json`, gelesen mit Valibot, wirken über die Zusammensetzung auf jeden Start und auf die Vorschau; Zurücksetzen je Wert und je Anbieter; `claudeSafeMode` zieht in den Eintrag `safe-mode`.

**Type:** task

**Blocked by:** 03, 04, 05, 06, 07

**Status:** ready-for-agent — braucht den Schlüssel `claudeSafeMode` aus dem Merge von `feature/agenten-zugriff`

## Abnahmekriterien

- [ ] Das Schema von `cli-calls.json` (aus 07) bekommt `paths` mit `entries`, `extra` und `env` (`profiles` kommt in 29); ein ungültiger Eintrag fällt weg und steht als `cli-calls.invalid` im Protokoll, der Rest wirkt; eine Abweichung auf einen unbekannten oder jetzt festen Eintrag wirkt nicht.
  - Prüfung: standard · Tests mit kaputter und alter Datei unter `fixtures/cli-aufrufe/` · manual
- [ ] Ändern, Entfernen und Zurücksetzen je Richtlinienwert, „Alle zurücksetzen“ je Anbieter; danach ist der Aufruf wieder genau die Vorgabe.
  - Prüfung: standard · Test: nach Zurücksetzen gleich der Aufzeichnung aus 02–06 · manual
- [ ] Zusatzargumente als Liste je Weg, vor `--` und vor dem Prompt; ein Treffer auf einen Protokolleintrag oder Wert je Aufruf wird beim Speichern mit `flag-locked` abgewiesen; ein Flag, das `--help` nicht nennt, ergibt beim Start `flag-unknown` (Claude, Codex und `agy`, mit den Proben aus 03–05).
  - Prüfung: standard · Tests je Grund · manual
- [ ] Zusatzvariablen als Paare aus Name und Wert je Weg, optional `secret`; Name nach `^[A-Za-z_][A-Za-z0-9_]*$` und ohne NUL im Wert, sonst `value-invalid`; ein Name, der eine feste Variable (Tokens, Tür, Endpunkt, `CODEX_HOME`, `MINIMAP_*`, Variablen der Allowlist, die Minimap selbst setzt) trifft, wird beim Speichern mit `flag-locked` abgewiesen; geheime Werte stehen gekürzt in Vorschau und Protokoll. Zurücksetzen nimmt alle Zusatzvariablen des Wegs weg.
  - Prüfung: standard · Tests je Grund und Test: Prozess bekommt die Variable, Vorschau kürzt den geheimen Wert · manual
- [ ] `preview(pathId)` nimmt dieselbe Zusammensetzung wie der Start; Werte je Aufruf als Platzhalter, Tokens gekürzt.
  - Prüfung: review · Test: Vorschau mit eingesetzten Werten gleich dem gestarteten Aufruf · manual
- [ ] Schreiben (auch Zusatzvariablen) nur aus dem Fenster (`clients: ['window']`); Erweiterungs-Host, CLI `minimap` und Agenten-API werden abgewiesen.
  - Prüfung: review · Test des Vertrags je Art der Verbindung · manual
- [ ] Migration von `claudeSafeMode`: ohne Eintrag in `cli-calls.json` gilt der alte Schlüssel beim ersten Lesen, danach nur `cli-calls.json`; Eintrag in `docs/breaking-changes.md`.
  - Prüfung: standard · Test: Datei mit `claudeSafeMode: true` ergibt `--safe-mode` in den Wegen, die es heute setzen · manual
- [ ] Eine Änderung wirkt auf den nächsten Start; laufende Prozesse bleiben unberührt. Ein Grund hält einen Autopilot- oder Inbox-Lauf an und steht als Wort am Lauf.
  - Prüfung: standard · Test mit laufendem Fake-Prozess und unbeaufsichtigtem Lauf · manual
- [ ] Nachtrag 2026-12-22 (Review): Ein Zusatzargument trifft einen festen Wert auch nicht über einen anderen Namen: Codex `-c` auf eine Tabelle über oder einen Schlüssel unter einem festen (`model_providers={…}`, `shell_environment_policy.exclude.0`) und Claude-Aliase (`-r`, `--allowed-tools`, `--disallowed-tools`, `--x=wert`, `-rwert`) sind `flag-locked`; einstellbare Geschwister bleiben frei.
- [ ] Nachtrag 2026-12-22 (Review): Ein Grund des Startdiensts erreicht den Nutzer als Art und Wort (`refusalFailure`) bei `--bg`, Autopilot, Befehlen der Sessions, `attach` und dem Start im Terminal; nativer Turn und Probe behalten ihn statt `unsupported`.
- [ ] Nachtrag 2026-12-22 (Review): Proben nehmen ihre gespeicherten Abweichungen (Vorschau = Start): `--version` der Programmsuche (auch `safe-mode`, Q29), die Proben von Codex und `agy`; `antigravity.quota` prüft Zusätze gegen `agy --help`; `claude.terminal` fragt vor dem Start die Hilfe (`terminalHelp`), ein vertipptes Flag ist `flag-unknown`, bevor die PTY startet.
- [ ] Nachtrag 2026-12-22 (Q49): Autopilot und `claude.background` nehmen Zusätze wie `--dangerously-skip-permissions` (Pro-Modus); nur die Sperre von Q45 gegen `full` bleibt.
- [ ] Nachtrag 2026-12-22 (Q29): `--safe-mode` gilt auf allen vier Wegen: Chat, versiegelte Prüfung, Probe und Kontingent, wie die Spec sagt; der Code (bisher nur Chat und versiegelte Prüfung) zieht nach.

## Comments

- 2026-12-21 (Umsetzung, Writer): Abweichungen je Weg in `cli-calls.json` (`paths` mit `entries`, `extra`, `env`) gelesen mit Rückfall und `cli-calls.invalid` (`src/shared/cli-calls/stored.ts`), Vorschau mit derselben Zusammensetzung (`preview.ts`), Dienst `createCliCallOverrides` mit Ändern, Zurücksetzen je Wert, Teil, Weg und Anbieter und der Migration von `claudeSafeMode` nach `safe-mode` von `claude.chat` und `claude.sealed-review` (`src/main/cli-calls/overrides.ts`); die gespeicherten Abweichungen wirken lazy über `StoredOverrides` auf jeden Start (Claude, Codex, agy, Kontingent), Probe-Wege ohne Abweichungen. `flag-unknown` prüft Claude über eine eigene `--help`-Probe im Startdienst (Terminal nur mit gemerkter Hilfe), Codex und agy über die Proben aus 04/05. Vertrag `cliCalls.*` nur `window`, Route `src/main/ipc/routes/cli-calls.ts`, Test je Art der Verbindung. Gründe des Startdiensts sind Gründe des Turns und `FailureKind`, mit Wort an Autopilot-Ursache und Inbox-Zustellung. Der bestehende Schalter `ProviderClaudeSafeMode.vue` liest und schreibt jetzt `safe-mode` über `cliCalls.*` statt `claudeSafeMode`; sonst keine Oberfläche (10).
- 2026-12-22 (Interview, Orchestrator): Entscheidung Q29 in der Spec; Nachtrag als offenes Kriterium. Q28 (Modus auf `--bg` fest) in 29.
- 2026-12-22 (Umsetzung, Writer): Nachtrag Q29 in `974dafc91`: Eintrag `safe-mode` (Richtlinie, Vorgabe aus, vor `--setting-sources`) auch in `claude.probe` und `claude.quota` (`src/shared/cli-calls/claude-runs.ts`); die Wege stehen einmal in `CLAUDE_SAFE_MODE_PATHS` (`src/shared/cli-calls/safe-mode.ts`), daraus Migration von `claudeSafeMode` und der eine Schalter `ProviderClaudeSafeMode.vue` (alle vier zugleich, aus setzt alle zurück). Proben und Kontingent liefen schon über den Startdienst mit gespeicherten Abweichungen; die `--help`-Probe für `flag-unknown` im Startdienst nimmt jetzt auch die Abweichungen von `claude.probe`. Aufzeichnungen: `claude-probe/version-hilfe-abgesichert.json` geändert, neu `claude-probe/anmeldung-abgesichert.json` und `claude-quota/abfrage-abgesichert.json`; übrige unverändert. Gegen Claude Code 2.1.354 geprüft: `auth status --json` und die Kontingentabfrage nehmen `--safe-mode` an und liefern dieselben Schlüssel wie ohne. `docs/breaking-changes.md` nachgezogen. `MINIMAP_TEST_WORKERS=4 npm run check:fast -- f9f5a6438` grün (Exit 0), `npm run quality:change -- --base f9f5a6438` ohne Befund.
- 2026-12-22 (Fixer, Review PR #315): Nachträge oben umgesetzt (Aliase und Tabellen, Gründe als Wort, Proben mit Abweichungen, `terminalHelp`, Q49); Gründe einmal aus `CLI_CALL_REASONS` (`CLI_CALL_STOPS`). Offen: `too-large` der Antwort an Hintergrund-Sessions (Q25) erreicht den Lauf der Autopilot-Frage nicht als Wort (`ipc/plugins/inbox/resume.ts` gibt nur `false`). Kriterien offen bis CI grün.
