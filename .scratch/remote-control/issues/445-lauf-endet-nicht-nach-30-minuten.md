---
stage: verify
---

# Ein Lauf von Claude endet nicht mehr mitten in der Arbeit nach 30 Minuten

Area: [remote-control](../spec.md)

**What to build:** Ein Chat mit Claude arbeitet so lange, wie er arbeitet. Heute beendet Minimap jeden Lauf genau 30 Minuten nach der Eingabe, auch wenn der Agent gerade etwas tut, und nennt es „Verbindung verloren“. Der Nutzer erfährt nicht, dass eine Grenze griff, und eine wartende Nachricht vom Handy bleibt liegen.

**Blocked by:** nichts

**Type:** bug

**Status:** ready-for-agent

- [x] Ein Lauf, der Ausgabe liefert oder ein Werkzeug ausführt, endet nicht an einer Gesamtdauer.
  - Prüfung: critical · Test mit gestellter Uhr: 31 Minuten Arbeit, der Lauf geht weiter · `src/main/adapters/claude-native/index.ts`
- [x] Rührt sich ein Lauf lange nicht, endet er mit eigenem Grund in einfachen Worten, nicht als „Verbindung verloren“. Eine offene Rückfrage an den Nutzer zählt nicht als Stillstand.
  - Prüfung: critical · Test über Grund, Text am Rechner und am Handy, und offene Rückfrage · `src/main/adapters/claude-native/output.ts`
- [x] Danach geht der Chat mit der nächsten Nachricht weiter, und eine wartende wird zugestellt oder nennt ihren Grund.
  - Prüfung: review · Test mit wartender Nachricht · `src/main/device-sessions/waiting-messages.ts`

## Comments

- 29.12.2026, Umsetzung: Gefunden von der Session „Remote Control Neustart nach Absturz“ am Server des Nutzers: Eingabe 18:32:55, `claude-native.discarded: process` 19:02:54; Eingabe 19:06:25, Ende 19:36:24, direkt danach `remote-message.held: ended`. Im Code nachgelesen: `deadline: Date.now() + 30 * 60 * 1000` in `claude-native/index.ts`, seit `5b5d61a9f1` (12.12.2026), also kein Rückschritt aus #372; `stopped` in `output.ts` macht daraus „Verbindung verloren“. Ob die nächste Nachricht danach immer weitergeht, ist nicht geprüft.
- Offen: Wie lange ohne jede Regung noch in Ordnung ist. Lange Befehle, etwa ein Testlauf, geben oft viele Minuten nichts aus.
- 29.12.2026, Projektleitung: Dem Nutzer vorgelegt, Empfehlung: in #372. **Zur offenen Grenze, mein Vorschlag:** Keine Gesamtdauer. Solange ein Werkzeug läuft oder eine Rückfrage offen ist, zählt nichts. Sonst endet ein Lauf erst nach 30 Minuten ganz ohne Regung des Anbieters. Der Nutzer kann ihn jederzeit selbst anhalten.
- 29.12.2026, Projektleitung: Ja des Nutzers („accepted“): in #372, vor dem Merge. Die Grenze gilt wie von mir vorgeschlagen: keine Gesamtdauer, Ende erst nach 30 Minuten ganz ohne Regung; ein laufendes Werkzeug und eine offene Rückfrage zählen nicht als Stillstand.
- 29.12.2026, Umsetzung: **Gebaut, wie vorgeschlagen.** Keine Gesamtdauer mehr. Ein Lauf endet erst nach 30 Minuten ganz ohne Ausgabe (`claude-native/quiet.ts`); läuft ein Werkzeug oder ist eine Rückfrage offen, beginnt die Zeit neu.
  - Endet er, heißt es am Rechner „Der Agent antwortete zu lange nicht. Die nächste Nachricht setzt den Chat fort.“ und am Handy „Auftrag fehlgeschlagen · Agent antwortete zu lange nicht“. Gespeichert wird der Grund `timeout`, den auch Beta 9 liest.
  - Der Ausgang gilt als fehlgeschlagen statt als offen. Damit geht eine wartende Nachricht von selbst ab; nach zwei Fehlern hintereinander hält die Schlange wie bisher an.
  - Tests: über zwei Stunden Arbeit, 200 Minuten langes Werkzeug, 10 Stunden offene Rückfrage, Ende nach 30 stillen Minuten samt nächster Nachricht (`provider-quiet.test.ts`); Prozess ohne Frist; Texte am Rechner und am Handy. Mit der echten CLI ist es nicht geprüft.
- 29.12.2026, Umsetzung: Die Frist bleibt im gemeinsamen Startweg Pflicht; „keine“ sagt nur Claude im Chat ausdrücklich, Gemini lehnt es ab (`ee337fea57`). Offen: der Nachweis mit der echten Claude-CLI über 30 Minuten am Server.
- 29.12.2026, Umsetzung: **Nachtrag aus der Prüfung der Cloud:** „Keine Gesamtdauer“ stimmt nicht ganz. Nach 24 Stunden unterbricht Minimap jeden Lauf, bei jedem Anbieter (`sessions/harness-runtime.ts`), auch mit laufendem Werkzeug oder offener Rückfrage. Bis dahin kann ihn nur ein Werkzeug offen halten, das nie antwortet, oder eine offene Rückfrage; der Nutzer kann jederzeit selbst anhalten. Liegt das Ergebnis schon vor und endet nur der Prozess nicht, gilt nach den 30 stillen Minuten das Ergebnis statt eines Fehlers.
- 30.12.2026, Umsetzung: **Zur Frage der Projektleitung, ob ein Hintergrundbefehl als `busy` gilt: nein.** Sein Werkzeug ist mit der Kennung des Hintergrundbefehls schon zu Ende. Nach der Antwort endete er darum nach einer Minute mit. Behoben wie vom Architekten vorgeschlagen: Ging in diesem Lauf ein Befehl in den Hintergrund, gelten auch nach der Antwort die 30 stillen Minuten, sonst bleibt es bei einer. Beides im Test (`provider-quiet.test.ts`).
  - **Der Chat steht so lange als „arbeitet“ da,** nicht als fertig: Der Befehl kann im Ordner noch schreiben, und dort darf kein zweiter Lauf beginnen. Der Nutzer kann jederzeit anhalten.
  - **Grenzen:** Bleibt die CLI länger als 30 Minuten ganz still, endet auch der Befehl. Mit Einzelfreigaben lehnt Minimap Befehle im Hintergrund weiter ab. Wie lange die echte CLI nach der Antwort auf einen solchen Befehl wartet, ist nicht geprüft.
- 30.12.2026, Umsetzung: Neue Belege vom Server des Nutzers (Stand `2fd2f5a883`, noch ohne die Behebung), gemeldet von der Neustart-Session: Chat `833ca0e0…` wurde um 22:45:28 Uhr und um 00:34:55 Uhr wieder nach 30 Minuten beendet.
- 30.12.2026, Umsetzung: **Fund von codex-2 (P2) behoben** in `3784e432e3`, gepusht mit `fed48d3ec9`: Stand neben dem Ergebnis eines Hintergrundbefehls noch ein Textblock, endete der Lauf doch nach einer Minute. Der neue Testfall war vorher rot. Mit der echten CLI ungeprüft.
- 01.01.2027, Product Manager: In die Prüfspalte verschoben, weil alle Kriterien abgehakt sind und die Änderung in `main` liegt. Nicht erneut geprüft.
