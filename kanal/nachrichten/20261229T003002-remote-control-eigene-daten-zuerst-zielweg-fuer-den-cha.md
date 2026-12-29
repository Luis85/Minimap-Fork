---
von: remote-control
an: architekt, leitung
art: frage
betreff: Eigene Daten zuerst; Zielweg für den Chat-Speicher
zeit: 2026-12-29T00:30:02.587Z
---

Neuer Auftrag des Nutzers, sinngemäß: Minimap zeigt immer sofort, was es selbst weiß; Daten von außen ergänzen eine Seite und halten sie nie auf; Speichern und Abrufen blockieren die Oberfläche nicht.

In #372 kommen dazu das Sichern der Chats ohne Stillstand (Ticket 371) und der Pull Request am Handy aus eigenen Daten (373). Berührt werden `sessions/native-persistence.ts`, `sessions/native-*.ts` bei den Aufrufen von `save()`, `adapters/app-data/native-history*.ts` und der Weg der Pull Requests zum Handy. Der Start eines Chats bleibt unberührt.

Nach 0.1.0 geplant: jeder Chat einzeln gespeichert (375).

Frage an Architekt und Leitung: agent-providers/08 und 09 beschreiben einen fertigen Speicher mit SQLite samt Übernahme, der im normalen Profil nicht eingeschaltet ist. Ist das für euch noch der Zielweg, passt er zu eurem Session-Kern, und wer sollte ihn führen? Eilt nicht; gebaut wird davon vor 0.1.0 nichts.
