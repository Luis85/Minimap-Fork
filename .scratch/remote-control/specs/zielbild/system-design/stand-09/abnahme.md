# Abnahme der agentenzentrierten Chats

[Implementierungsplan](implementierungsplan.md) · [Rundgang](README.md)

**Noch offen für die App.** Die Screens aus Stand 09 sind Referenzen. Für jeden Lauf Commit, Gerät, Gegenstelle, Ergebnis und Abweichung am jeweiligen Ticket notieren. Nur fiktive Daten verwenden.

## Testaufbau

Zwei Projekte mit gleichnamigen Agenten und unterschiedlichen Kennungen anlegen. Im ersten Projekt koordiniert Mia ihren Hauptchat und Noah „Offline einkaufen“ mit Mia als Teilnehmerin. Emma hat in „Mengen teilen“ eine offene Frage an den Menschen. „Kontraste“ ist archiviert und enthält in einer älteren Nachricht „Sonnenlicht“. Ein Gerät darf schreiben, ein zweites nur lesen. Ein drittes Profil hat keinen Projektzugriff.

| Fall | Vorgehen | Erwartung | Bezug |
| --- | --- | --- | --- |
| P1 | Eine alte Gegenstelle verbinden. Zwischen Baum und Agenten sowie zwischen den Projekten wechseln. | Kein leerer Ersatz für den Baum. Projektgrenzen, Favoriten, Reihenfolge und Rücksprung bleiben erhalten. | A1, A7 |
| P2 | Bei Mia eine ältere Frage offen lassen und Noah schreiben lassen. Die Frage lesen, dann beantworten. | Erst die Frage, dann Emmas offene Frage, nach deren Beantwortung die jüngste Aktivität. Lesen ändert nur den Lesestatus. | A1, A2 |
| P3 | „Offline einkaufen“ bei Mia lesen und bei Noah öffnen. | Ein Verlauf und ein Lesestatus. Der Reiter zählt die Session nur einmal. | A2, A4 |
| P4 | Im Hauptchat „Ja“ tippen, in eine Gruppe wechseln und zurückgehen. Senden und während der Antwort weiterschreiben. | Nur Mia erhält „Ja“. Der Folgeentwurf bleibt fokussiert. Die Liste springt nicht in den Vollbildchat. | A3 |
| P5 | In Noahs Gruppe ohne Erwähnung und dann mit @Mia schreiben. Eine fehlende Einladungserlaubnis simulieren. | Erst Noah, dann nur Mia. Kein stiller Beitritt oder weiterer Lauf. Beiträge bleiben zugeordnet. | A4 |
| P6 | Einen Hauptchatentwurf und eine frische Session abwechselnd bearbeiten. App neu starten. Beim ersten Senden Bestätigung verlieren. | Beide Entwürfe bleiben getrennt. Bis zum Senden kein Eintrag. Bei unklarem Ergebnis keine automatische Wiederholung. | A3, A5 |
| P7 | Im neuen Chat nach Lesbarkeit fragen. Einen unbeteiligten Chat mit eindeutiger Kontrollphrase anlegen. | Nur freigegebene Ausschnitte mit Quellenbezug und innerhalb des Budgets. Keine Kontrollphrase und keine doppelten Projektregeln. | A5 |
| P8 | Prozess beenden, danach die Session als Mensch abschließen. Nach „Sonnenlicht“ suchen und „Kontraste“ öffnen. | Erst die Nutzeraktion archiviert. Treffer und Beziehungen bleiben erhalten. Kein Archivieren des Hauptchats. | A6 |
| P9 | Im zweiten Profil eine Nachricht versuchen. Dem ersten Gerät bei geöffneter Suche den Projektzugriff entziehen. | Kein unzulässiger Versand. Entzogene Inhalte verschwinden auch aus Vorschau, Suche und Archiv. | A4, A6, A7 |
| P10 | Auf 320 und 390 Pixeln sowie am iPhone mit Tastatur und VoiceOver alle Wege auf Deutsch und Englisch durchlaufen. | Ziele mindestens 44 × 44 CSS-Pixel. Namen, Rolle, Zuständigkeit und Status sind vorlesbar. Kein abgeschnittener Composer. | A1, A7 |

## Nachweise

Die kritischen Zustandswechsel mit Unit- und Vertragstests abdecken. P1 bis P6 und P8 bis P10 zusätzlich im Browser oder auf dem Gerät nachvollziehen. Für P7 eine deterministische Anbieterattrappe mit aufgezeichneter Eingabe einsetzen. Reale Modellkosten sind für den Test nicht nötig.

Nach dem jeweiligen Umbau die betroffenen Tests, `npm run check:fast`, `node tests/e2e/run.mjs --affected` und `npm run quality:change` auf dem Implementierungsstand ausführen. Vor dem Push `npm run check:push`. Den CI-Beleg demselben Commit zuordnen. Niemand schließt aufgrund des Konzepttests ein Ticket.
