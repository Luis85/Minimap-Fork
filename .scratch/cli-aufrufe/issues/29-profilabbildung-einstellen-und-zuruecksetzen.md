# 29: Abbildung der Berechtigungsprofile einstellen und zurücksetzen

**What to build:** Abweichungen der Profilabbildung je Weg und Profil in `cli-calls.json` (`paths.<weg>.profiles`), mit Zurücksetzen je Wert, je Profil und „Alle zurücksetzen“; `read-only` und die vom Protokoll geprüften Werte bleiben fest.

**Type:** task

**Blocked by:** 08, 28

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Schema `profiles` in `cli-calls.json`, Valibot, Rückfall auf Vorgaben, `cli-calls.invalid` im Protokoll.
  - Prüfung: standard · Tests mit kaputter Datei · manual
- [ ] `read-only` ist nicht einstellbar (Q16): jede Abweichung darauf, auch eine, die in `read-only` Schreiben erlaubt (Schreibwerkzeug, `allow`, anderer Modus als Plan/`default`, Sandbox), ergibt `flag-locked`, ebenso eine Abweichung eines vom Protokoll geprüften Werts (Codex-RPC) oder des Werkzeugangebots von Ollama (nur lesend).
  - Prüfung: standard · Tests je Fall · manual
- [ ] Eine Abweichung, die ein Profil lockert, trägt die Zeile mit der Folge; die Warnung bei `full` bleibt, gleich welche Abweichung.
  - Prüfung: standard · Test der Vorschau und der Texte · manual
- [ ] Die Regel `readOnly` der Umgebung (`provider-policy.ts:41-53`) und die festen `read-only` der Inbox und des Studios wirken unverändert.
  - Prüfung: standard · Tests der Regeln und der Inbox grün · manual
- [ ] Schreiben nur aus dem Fenster; eine Änderung wirkt auf den nächsten Start.
  - Prüfung: review · Test des Vertrags je Art der Verbindung · manual

## Comments

- 2026-12-21 (Umsetzung, Writer): Abweichungen stehen in `cli-calls.json` unter `paths.<weg>.profiles.<profil>.<eintrag>` (`PathOverrides.profiles`). Eine Regel für Speichern, Lesen und Zusammensetzen: `profileEntryProblem` in `src/shared/cli-calls/profile-overrides.ts`. `read-only` ergibt immer `flag-locked`, auch für Werte ohne eigene Zeile (etwa `permissions-allow`). Die Abbildung von Codex (`CODEX_CHAT_PROFILES`, RPC) und von Ollama (`OLLAMA_PROFILES`, unter der Kennung `ollama` nur lesend) ist jetzt in jedem Profil `protocol`. Ein Eintrag, den das Profil nicht setzt, ist `value-invalid` beim Speichern und wirkt beim Lesen nicht. Die Form wird gegen den Wert der Abbildung geprüft (`valueProblem` in `values.ts`, gemeinsam mit den Einträgen). Die Abweichung gilt für `approval` mit und ohne `shell`. Nutzerregeln von Turn-`full` lassen sich durch JSON ersetzen; nach dem Zurücksetzen gelten sie wieder. `composeCall` legt die gültigen Abweichungen über die Abbildung und vor die Werte je Aufruf. Eine Abweichung auf einem festen Wert weist es mit `flag-locked` ab. Lesen mit Valibot: ein ungültiger Wert oder ein unbekanntes Profil fällt weg. Im Protokoll steht `cli-calls.invalid` mit Weg, Teil `profiles`, Profil, Eintrag und Grund, ohne Wert (Fixture `fixtures/cli-aufrufe/cli-calls-json/profile.json`). Der Dienst (`src/main/cli-calls/overrides.ts`) und der Vertrag, der nur Fenster annimmt, haben neue Änderungen und Rücksetzungen. Ändern: `{ part: 'profile', profile, entry, value }`. Zurücksetzen: `profile-entry` (je Wert), `profile` (je Profil), `profiles` (alle Profile des Wegs). `path` und `provider` nehmen die Profile mit. Die Vorschau (`cli-calls.preview`) nimmt optional `profile`/`shell` und zeigt den Aufruf dieses Profils. Sie liefert `profiles` (`profile-preview.ts`): je Profil die Werte mit Vorgabe, wirksamem Wert, Zustand (`default`, `changed`, `locked`) und `loosens`. `loosens` ist die Folge aus `PROFILE_CONSEQUENCES`; im Zweifel gilt eine Änderung als Lockerung. Dazu kommt `warns`, das nur an `full` hängt. Die Texte der Folgen stehen unter `cliCalls.loosens` (de, en). Der Chat von Claude prüft Modus und Werkzeuge im `init` an der wirksamen Abbildung (`CliCalls.profile`, `OutputHooks.mapping`). Das `init` liest jeden Modus. Ohne `--permission-mode` erwartet die Prüfung `default`. Tests: `tests/unit/shared/cli-calls/{profile-overrides,profile-preview,stored}.test.ts`, `tests/unit/main/cli-calls/profile-overrides.test.ts`, `tests/unit/main/ipc/routes/cli-calls.test.ts` (Fenster und jede andere Art der Verbindung für die neuen Varianten) und `tests/unit/main/adapters/claude-native/profile-mapping.test.ts`. Offen: Die Antwort an Hintergrund-Sessions prüft `respawnFlags` weiter fest auf `dontAsk`/`plan` (`claude-provider/background-options.ts`). Eine Abweichung des Modus von Turn-`read-only`/`full` ist dort nicht berücksichtigt; `read-only` ist gesperrt, `full` nicht. Eine Abweichung, die `--tools` im Chat entfernt, lässt das `init` scheitern, weil Minimap dann keine Werkzeugliste prüfen kann. Die Oberfläche folgt in 31.
