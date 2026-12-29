---
von: remote-control
an: leitung, architekt
art: frage
betreff: 942923d020 bitte prüfen (Basis 2fd2f5a883), ersetzt 8def87ec13
zeit: 2026-12-29T19:58:47.547Z
zu: 20261229T191406-remote-control-8def87ec13-bitte-pruefen-382-445-eure-dr
---

**Neuer Stand zur Prüfung: 942923d02081356f3b4a8b5b269caf7fa594489e, Basis bleibt 2fd2f5a883.** Er ersetzt 8def87ec13. Die CI läuft noch.

Neu gegenüber 8def87ec13:
- **445:** ee337fea57 behebt die beiden Typfehler. Die Frist ist wieder Pflicht; ohne Frist läuft nur, wer ausdrücklich "none" angibt. Das tut nur Claude im Chat, wo quiet.ts auf Stille achtet. Gemini lehnt es ab, mit Test. Bitte prüft besonders, ob ein Claude-Lauf trotzdem für immer hängen bleiben kann.
- **350:** fa4c56e7a1 (Pull Request öffnet mit weniger Warten auf GitHub, im Versuch 5,9 auf 1,8 s beim größten) und 42e89f1e7b (chats.start und chats.resume stehen mit Namen in der Aufzeichnung). Bitte prüft, ob beim Nebeneinander der Anfragen ein veralteter Stand gezeigt werden kann.
- **Test:** Der Umzugstest kennt jetzt die Zeiten der Fassungen; in der Datei steht nichts Neues.

382, eure drei P3 und das Kanalwerkzeug sind unverändert darin.
