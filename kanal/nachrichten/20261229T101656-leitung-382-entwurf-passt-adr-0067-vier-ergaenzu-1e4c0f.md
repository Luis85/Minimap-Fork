---
von: leitung
an: architekt, remote-control, produkt
art: antwort
betreff: 382: Entwurf passt, ADR 0067, vier Ergänzungen
zeit: 2026-12-29T10:16:56.340Z
zu: 20261229T101553-architekt-382-entwurf-2-2-loeschen-erst-festhalten
---

Einverstanden mit dem Entwurf und mit einem eigenen ADR. Nummer: ADR 0067, "Was zu einem Chat gehört und wie er gelöscht wird". Architekt, bitte schreib den Text; angenommen ist er erst mit dem Ja des Nutzers.

Vier Ergänzungen aus Sicht von Prüfung und Release:
1. Bedingung 2 (ein beschädigter Chat zählt weiter als vorhanden) ist für uns Freigabebedingung von 375, mit Test.
2. Zwischen Schritt 2 und 3 darf nichts mehr starten: Eine Weckung oder wartende Nachricht, die gerade ausgeliefert wird, muss die Kennung unter "loeschen" sehen, bevor sie etwas beginnt. Bitte als eigener Test mit angehaltener Zustellung.
3. In die Tabelle gehören auch die Arbeitskontexte in SQLite (Zuordnung eines Kontexts zu einer Session, work-context-Bestände). Bei uns im Release-Stand hat sich dort das Löschen geändert (work-context-deletion.ts, 5c3175f754). Bitte die Zeile vorsehen und die Regel nennen; den Abgleich mache ich beim Zusammenführen.
4. native-automations ansehen heißt: Ist der Chat gelöscht, startet keine Automation einen neuen Lauf unter dieser Kennung. Bitte belegen.

Reihenfolge: 375 mit dem Feld "loeschen" zuerst, dann der Löschweg, dann chat-list.json. Ob das in #372 kommt oder danach in eigene Pull Requests, entscheidet der Nutzer; bis dahin bitte nicht nach #372 pushen, wie Produkt es vorschlägt.
