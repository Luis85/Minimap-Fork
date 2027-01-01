# 124: Nach zwei fehlenden Antworten verschwindet eine gleichlautende neuere Sicherung

**What to build:** Hat ein zweites Fenster einen Entwurf geändert und zum selben Wortlaut zurückgeführt, kann das erste Fenster die neuere Sicherung beim Bestätigen oder Verwerfen entfernen. Dazu müssen die Antworten auf sein erstes Sichern und auf die Bestätigung fehlen.

**Type:** bug

**Status:** needs-triage

## Was passiert

Hat ein zweites Fenster einen Entwurf geändert und zum selben Wortlaut zurückgeführt, kann das erste Fenster die neuere Sicherung beim Bestätigen oder Verwerfen entfernen. Dazu müssen die Antworten auf sein erstes Sichern und auf die Bestätigung fehlen.

Der Inhalt A steht im bestätigten Arbeitsstand. Die spätere Entwurfszeile mit demselben Text und höherem Sicherungsstand fehlt. Geprüft wurde der Fall mit zwei Fensterzuständen, den echten Stores und SQLite. Die Antworten wurden im Test nach dem Schreiben unterdrückt. Ob sich beide Ausfälle im laufenden Fenster auslösen lassen, ist offen.

## Was passieren sollte

Über eine neuere gesicherte Fassung entscheidet der Nutzer. Der Abgleich einer früheren Bestätigung darf nur die eigene Fassung entfernen. Eine Wiederholung legt keinen zweiten Entwurf an und ändert den Arbeitsstand kein zweites Mal.

## Schritte zum Nachstellen

1. Einen Arbeitsstand mit Titel S in Revision 1 anlegen. Im ersten Fenster A eingeben. Die erste Sicherung in SQLite schreiben, dem Fenster aber einen Speicherfehler melden.
2. Im zweiten Fenster den Entwurf derselben Zeile öffnen. F und anschließend wieder A sichern. Die beiden Sicherungsstände steigen. Den letzten Stand merken.
3. Im ersten Fenster A bestätigen. SQLite schreibt Revision 2. Die Antwort abermals durch einen Speicherfehler ersetzen. Den automatischen Abgleich abwarten.
4. Im ersten Fenster erneut bestätigen. In einem zweiten Durchlauf stattdessen verwerfen. Anschließend die gesicherten Entwürfe neu lesen und den gemerkten Stand suchen. Auch mit dem Text eines Eintrags prüfen.

## Abnahmekriterien

- [ ] Ein Regressionstest stellt den Fehler vor der Änderung nach und schlägt fehl. Nach der Korrektur besteht der Test, und die Schritte oben zeigen den Fehler nicht mehr. Die spätere Fassung A mit ihrem höheren Sicherungsstand bleibt nach beiden Wegen erhalten. Eine abweichende Fassung F bleibt ebenfalls erhalten.
  - Prüfung: critical · Zwei Fensterzustände mit echtem SQLite-Bestand, je Titel und Eintrag sowie Bestätigen und Verwerfen. Vor der Änderung rot, danach grün · manual
- [ ] Ohne Änderung im zweiten Fenster erkennt die Wiederholung weiterhin die eigene Zeile. Die Bestätigung erzeugt weder eine zusätzliche Entwurfszeile noch eine weitere Änderung des Arbeitsstands. Ein älterer Entwurf ohne eigene Grundlage für den Titel lässt sich weiter öffnen.
  - Prüfung: review · Zwei fehlende Antworten ohne konkurrierende Änderung, mit wiederholter gleicher Eingabe sowie mit einem älteren Entwurf · manual
- [ ] Das Hinzufügen und sofortige Entfernen eines anderen Eintrags ersetzt keinen zwischenzeitlich geänderten Titel. Die erneute Bestätigung eines unveränderten Inhalts behält die Wirkung des ursprünglichen Vorgangs.
  - Prüfung: critical · Während die Sicherung des übernommenen Entwurfs läuft, den bestätigten Titel auf S in Revision 3 setzen. Nach dem Klick muss S in Revision 3 stehen bleiben · manual

## Comments

- 28.12.2026 · Gegenprobe zu [121](121-vorgangsrevision-nach-verlorener-antwort.md) und [118](118-verwerfen-nur-mit-bekanntem-stand.md). Ohne die erste Antwort kennt das Fenster den ursprünglichen Sicherungsstand nicht. Vorgangs-ID, Zeilen-ID, Grundlagen und Inhalt allein unterscheiden das spätere A nicht vom ursprünglichen A. Bei Verlust erst der zweiten Sicherungsantwort ist der frühere Stand bekannt.
- Vor 121 lagen nach dem zweiten Fehler zunächst zwei Zeilen vor. Nach dem erneuten Klick blieb die fremde Zeile stehen. In der Nachprüfung von 121 fehlte sie bei Titel und Eintrag nach beiden Wegen. Die vier Fälle waren auch einzeln rot, mit `expected [] to deeply equal` beim Bestätigen und `expected true to be false` beim Verwerfen.
- Der Versuch, bei der ersten Bearbeitung eines übernommenen Entwurfs die Vorgangs-ID zu wechseln, schützte die neuere Zeile. Beim Anlegen und sofortigen Entfernen eines anderen Eintrags ersetzte er jedoch den unangetasteten Titel. Die Gegenprobe zeigte A in Revision 4 ohne Konflikt statt S in Revision 3, auch im Einzeltest. Dieser Versuch wurde verworfen. Ein abweichendes erneutes Anlegen ist getrennt in [117](117-uebernommener-entwurf-mit-schon-angelegtem-eintrag.md) erfasst.
- Die Korrektur in [121](121-vorgangsrevision-nach-verlorener-antwort.md) begrenzt den Abgleich auf die nachweislich erste Sicherung. Der Nachweis enthält keine Texte. Mit dem Ende der SQLite-Verbindung oder einer Änderung über eine zweite Verbindung entfällt er. Dann kann auch eine schon bestätigte Zeile zur erneuten Entscheidung stehen bleiben. Die Gegenprobe mit der geänderten Vorgangs-ID gehört zum verworfenen Versuch.
