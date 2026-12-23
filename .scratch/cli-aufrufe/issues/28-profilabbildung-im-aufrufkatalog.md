# 28: Abbildung der Berechtigungsprofile im Aufrufkatalog, genau wie heute

**What to build:** Was jedes Profil je Anbieter und Weg setzt (Claude-Chat, Agenten-Turn Claude, Dialog „Neue Session“ mit `claude --bg`, `agy --mode` in Turn und `agy -i`, Codex-RPC, Werkzeugangebot von Ollama; Q16), steht als Einträge mit `profile` im Aufrufkatalog; die Adapter lesen die Abbildung nur noch dort; Ergebnis Argument für Argument wie heute.

**Type:** task

**Blocked by:** 03, 04, 05, 27

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] `permissionMode`, `writeTools` (`claude-native/request.ts:57-69`), Modus und Werkzeuge in `claude-provider/turns.ts:61-89`, `modeFlags` (`gemini-provider/turns.ts:48-51`) und `policy` (`codex/turn.ts:21-38`) sind Einträge des Katalogs; die Adapter haben keine Abbildung mehr.
  - Prüfung: review · Suche im Code · manual
- [ ] Ein Profilmodell nach Q10: Kennungen `read-only`, `approval`, `workspace`, `full`, je Weg eine Teilmenge (Chat alle vier, Agenten-Turn `read-only`, `workspace`, `full`); `capabilityProfileSchema` und `profile` in `native-values.ts:15` nehmen die neuen Namen; gespeicherte alte Namen (`edit`, `bypass`) (`capability_profile`, Optionen gespeicherter Chats) werden beim Lesen umbenannt und bleiben lesbar.
  - Prüfung: standard · Test: alte Inbox-Profildatei und alter Chat gelesen · manual
- [ ] Aufrufe je Profil genau wie heute: Aufzeichnung unter `fixtures/cli-aufrufe/` je Weg und Profil; `claude-native/{request,permission-modes}.test.ts`, `claude-provider/turns.test.ts`, `gemini-provider/turns.test.ts`, `codex/provider.test.ts`, `ollama/provider.test.ts` ohne Änderung der Erwartung grün.
  - Prüfung: standard · Vergleichstest je Weg und Profil · manual
- [ ] Die Prüfung des Modus im `init` (`request.ts:56`) und der Rückmeldung von Codex (`runtime.ts:125-129`) nimmt den Wert aus der Abbildung.
  - Prüfung: standard · Test: Fake-CLI meldet anderen Modus → Abbruch wie heute · manual
- [ ] Dialog „Neue Session“ und `agy -i` bieten Profile statt der Wörter der CLIs; Vorgabe der Abbildung nach der Spec (`read-only` → `plan`, `approval` → `manual`, `workspace` → `acceptEdits`, `full` → `bypassPermissions`; `agy -i`: `plan`, `accept-edits`, `auto`); der gestartete Aufruf ist für jeden heutigen Modus, der eine Entsprechung hat, gleich; `auto` und `dontAsk` bleiben als Werte einer Abbildung erreichbar.
  - Prüfung: standard · Vergleichstest je Modus; `shared/claude/claude-cli.test.ts`, `gemini-provider/interactive.test.ts` grün · manual
- [ ] Werkzeugangebot von Ollama je Profil (`read-only`, `approval`) als Einträge mit `profile` ohne Weg mit Prozess; `ollama/conversation.ts:76-77,130` liest es aus dem Katalog.
  - Prüfung: standard · `ollama/provider.test.ts` grün · manual
- [ ] Turn-`full` nimmt die Regeln aus `settings.json` des Nutzers wie heute (`turn-settings.ts:109-120`), als Wert mit Quelle „Nutzerregeln“.
  - Prüfung: standard · `claude-provider/turns.test.ts` grün · manual

## Comments
