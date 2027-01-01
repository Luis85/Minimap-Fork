---
stage: verify
---

# 432: Eine Antwort lässt den Agenten weiterarbeiten, auch wenn er nicht mehr wartet

**What to build:** Beantwortet der Nutzer eine Interaktion, nachdem der Agent seinen Zug beendet hat, bekommt der Agent die Antwort und arbeitet weiter. Das gilt am Rechner und am Handy.

**Type:** bug

**Status:** ready-for-agent

Gehört zu 430, vor dem Merge von #372.

**Befund** (im Code gelesen): `session-delivery.ts` kann den Hinweis senden, bekommt beim Zusammenbau aber keine Erlaubnis (`deliveryGrant`). Die Erlaubnis gab der Nutzer am 29.12.2026.

## Abnahmekriterien

- [x] Wartet der Agent nicht mehr, geht seine Session mit der Antwort weiter, ohne dass der Nutzer noch etwas tut.
  - Prüfung: critical · Test über alle Anbieter mit nativen Chats, E2E mit Fake-Agent
  - Beleg: test · tests/unit/main/ipc/plugins/interactions/phone-answers.test.ts (Claude, Codex, Gemini, Ollama), tests/e2e/jobs/18-vom-handy-weiterarbeiten/frage-am-handy-beantworten.e2e.mjs; offen: Nutzer am iPhone
- [x] Wartet er noch, kommt die Antwort genau einmal an. Es entsteht kein zweiter Lauf.
  - Prüfung: critical · Test mit beiden Reihenfolgen
  - Beleg: test · tests/unit/main/ipc/plugins/interactions/phone-answers.test.ts (beide Reihenfolgen, dazu abgeholt ohne Bestätigung)
- [x] Arbeitet der Agent gerade an etwas anderem, reiht sich die Antwort ein wie eine Nachricht.
  - Prüfung: standard · Test
  - Beleg: test · tests/unit/main/ipc/plugins/interactions/phone-answers.test.ts
- [x] Lässt sich die Session nicht fortsetzen, bleibt die Antwort gesichert, und der Nutzer sieht den Grund.
  - Prüfung: critical · Test
  - Beleg: test · tests/unit/main/ipc/plugins/interactions/phone-answers.test.ts; der Grund am Rechner in DecisionsList.test.ts, am Handy in AgentQuestions.test.ts
- [x] Endet Minimap zwischen Sichern und Zustellen, geht die Antwort nach dem Start weder verloren noch doppelt hinaus.
  - Prüfung: critical · Test mit Neustart
  - Beleg: test · tests/unit/main/ipc/plugins/interactions/phone-answers.test.ts (Neustart vor und nach dem Hinausgehen)

## Comments

- 29.12.2026, Umsetzung: angelegt nach den Entscheidungen des Nutzers in 430.
- 29.12.2026, Projektleitung: Freigegeben. Zusätzlich: Eine Antwort startet nichts in einem gelöschten Chat und nichts in einem Projekt, das geschlossen ist; sie bleibt dann gesichert, mit Grund. Die weitergehende Session hat dieselben Rechte wie vorher, nie mehr. Das gehört in die Prüfung der Cloud.
- 29.12.2026, Projektleitung: Aus dem Kanal übernommen (Architekt, Leitung). Der Hinweis enthält weiter nur den Verweis auf die Frage und eine feste Kennung je Antwort, so gibt es höchstens einen Lauf. Geprüft wird beim Annehmen und beim Zustellen: Das Gerät löst nur aus, was es selbst dürfte. Vor dem Start: Chat besteht und wird nicht gelöscht, Projekt offen, kein anderer Lauf; sonst steht sichtbar „noch nicht zugestellt“ da. Eine Antwort ist Inhalt, keine Freigabe. Aus `deliveryGrant`, heute eine Erlaubnis für ein Ereignis, wird eine dauerhafte Regel; das Ja des Nutzers bitte mit Wortlaut in `agent-harness/13` nachtragen.
- 29.12.2026, Umsetzung: Gebaut. Eine Antwort beginnt höchstens einen Lauf: Ihre Kennung steht fest, bevor etwas hinausgeht. Sie wartet mit sichtbarem Grund, wenn der Chat oder sein Ordner belegt ist, das Projekt zu ist, Remote Control ruht, der Autopilot an dem Pull Request arbeitet oder das Gerät sein Recht verlor. **Grenze:** Ein beendeter Chat mit einem unbeaufsichtigten Profil geht nur lesend weiter, wie bei jeder Nachricht ohne anwesenden Nutzer.
- 30.12.2026, Umsetzung: **Funde der Cloud zu `656efc34da` behoben.** Von wem eine Antwort kam, steht jetzt für jede da, auch vom Rechner (`answer-senders.json`). Ohne Eintrag oder wenn er sich nicht lesen lässt, beginnt nichts von selbst; die Antwort bleibt gesichert, sichtbar und abholbar. Antworten aus der Zeit davor starten beim ersten Start also keinen Lauf.
  - Ein Lesefehler ist ein eigener Grund, nie eine leere Liste. Vergessen wird die Herkunft erst, wenn der Agent die Antwort bestätigt hat oder die Frage weg ist.
  - Das Recht des Geräts, Freigabe und Autopilot werden unmittelbar vor der Übergabe noch einmal gefragt. Archivierte Chats warten mit Grund. Bricht der Lauf ab, nachdem der Agent die Antwort holte, erfährt es der Nutzer. Jeder Grund nennt den nächsten Schritt, am Rechner auch im Rahmen und an der Karte.
  - Belege: `phone-answers.test.ts` (alte Antwort, neue Antwort, Antwort kurz vor dem Neustart) und `device-answers.test.ts` (Lesefehler und kaputte Datei, je mit entzogenem Gerät).
- 01.01.2027, Product Manager: In die Prüfspalte verschoben, weil alle Kriterien abgehakt sind und die Änderung in `main` liegt. Nicht erneut geprüft.
