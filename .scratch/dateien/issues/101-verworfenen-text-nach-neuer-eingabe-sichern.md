# 101: Erneut eingegebener Markdown-Text bleibt nach „Verwerfen“ ohne Sicherung

**What to build:** Bleibt eine Markdown-Datei nach „Verwerfen“ offen und gibt der Nutzer denselben Text erneut ein, fehlt die lokale Sicherung. Bei einem Absturz geht die neue Eingabe verloren.

**Type:** bug

**Status:** needs-triage

**Blocked by:** 99

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · [Paket 02](../../architecture/pakete/02-offene-fehler.md)

## Was passiert

Bleibt eine Markdown-Datei nach „Verwerfen“ offen und gibt der Nutzer denselben Text erneut ein, fehlt die lokale Sicherung. Bei einem Absturz geht die neue Eingabe verloren.

Der Editor zeigt die Änderung an. Die lokale Sicherung behandelt den Text weiter als verworfen. Wechselt der Nutzer dagegen vor der nächsten Eingabe den Tab und kommt zurück, kann der verworfene Text schon ohne neue Eingabe wieder als Sicherung erscheinen.

## Was passieren sollte

Nach „Verwerfen“ bleibt die lokale Sicherung auch beim Tabwechsel leer. Sobald der Nutzer wieder tippt, sichert Minimap die neue Eingabe mit dem aktuellen Stand der Datei als Grundlage. Das gilt auch für denselben Wortlaut.

## Schritte zum Nachstellen

1. „Automatisch speichern“ ausschalten. Eine Markdown-Datei mit dem Inhalt „x“ öffnen, „EINS“ eingeben und das Speichern starten. Im Test die Schreibantwort zurückhalten.
2. Den Tab schließen. Während Minimap wartet, „ZWEI“ eingeben und das Feld in einen neuen Tab verschieben.
3. Das Schreiben von „EINS“ bestätigen und bei der Rückfrage „Verwerfen“ wählen. Die Datei bleibt im neuen Tab offen.
4. Den Text auf „EINS“ zurücksetzen und „ZWEI“ erneut eingeben. Nach 250 Millisekunden noch vor dem Verlassen die lokale Sicherung prüfen.
5. Als zweite Variante in Schritt 2 über die Suche eine andere Datei öffnen und während der Wartezeit nach der Eingabe „ZWEI“ dasselbe Suchziel daneben öffnen. Schritte 3 und 4 im ursprünglichen Feld wiederholen.
6. Als Gegenprobe nach Schritt 3 den Tab wechseln und zurückkehren, ohne zu tippen.

## Abnahmekriterien

- [ ] Ein Test stellt den Fehler vor der Korrektur nach und besteht danach. Bei beiden Wegen liegt die erneute Eingabe „ZWEI“ nach der Sicherungsfrist mit „EINS“ und dessen Hash als Grundstand vor.
  - Prüfung: review · Verzögerte Schreibantwort beim Tabwechsel und beim erneuten Öffnen des Suchziels, Kontrolle der Sicherung im offenen Feld · manual
- [ ] Ein bestätigtes Verwerfen gilt auch im abgehängten und wieder eingehängten Feld bis zur nächsten Eingabe. Gleicher Wortlaut und eine noch laufende Löschung verhindern die neue Sicherung nicht.
  - Prüfung: review · Ohne Eingabe bleibt die Sicherung leer, danach hat der gleichlautende Text eine neue Revision · manual
- [ ] Eine zum Verwerfen vorgemerkte Sicherung bleibt bei abgebrochenem Beenden erhalten. Die neue Eingabe überschreibt keine gleichlautende fremde Revision.
  - Prüfung: review · Revision nach dem Feldwechsel vergleichen und bei einer fremden Änderung den Schreibkonflikt prüfen · manual

## Comments

28.12.2026 · Befund bei der Nachprüfung von dateien/99. Ob ein verschobenes Feld beim Verlassen noch zu den betroffenen Feldern gehört, ist Gegenstand von oberflaechen-architektur/23.

- Auf `425fa1a47b` unter Linux mit Node 24, den Stores für Editor und Navigation sowie dem Vorschaumodell lieferten beide Wege und die direkte gleichlautende Eingabe jeweils `null` statt der erwarteten Sicherung. Nach erneutem Einhängen ohne Eingabe stand dagegen „ZWEI“ statt `null`. Alle vier Fälle scheiterten auch in der Einzelwiederholung.
- Die Editor-Sitzung unterscheidet vorgemerktes und bestätigtes Verwerfen. Beim Feldwechsel geht dieser Stand mit dem Entwurf weiter. Die Markdown-Sicherung folgt derselben Entscheidung wie der Editor bei einer neuen Eingabe.
- Nach der Änderung bestanden zwölf lokale Proben. Dazu gehörten das spätere Einhängen, die Übergabe an ein schon eingehängtes Feld, ein abgebrochener Wechsel, eine verzögerte Löschung und eine fremde Revision. Die Antworten von Datei- und Sicherungsspeicher waren nachgebildet.
- Die Prüfungen am integrierten Stand einschließlich der neuen Unit-Tests stehen aus. Die Kriterien bleiben offen. Die App, Windows und macOS wurden hier nicht geprüft.
- Bei der Nachprüfung blieb eine gleichlautende neue Eingabe während des Beendens ohne Widerruf. Nun gilt „Verwerfen“ nur für die Eingabe beim Klick. „Speichern“ gilt dagegen dem Wortlaut, auch wenn ein bereits sauberes Feld erneut erscheint, während eine andere Datei noch schreibt. Die fünf Fälle zum wiederholten Wechsel und die 57 Fälle zum Beenden bestanden nach der Änderung.
- Auch nach einer Rücknahme, nach erfolgreichem Speichern und nach „Neu laden“ bleibt die Zustimmung beim Nachladen eines sauberen Feldes gültig. Eine echte Eingabe widerruft sie. Sechs weitere Proben mit noch ausstehender Schreibantwort und Rücknahme schützten den neuen Text auch beim Feldwechsel.
- Bei der gemeinsamen Prüfung mit [99](99-zurueckgenommene-aenderung-kommt-wieder.md) konnte dieselbe Revision nach einer erneuten Eingabe stehen bleiben. Dazu musste das Verwerfen zwischen dem Klick auf „Wiederherstellen“ und dem Ende des Nachlesens liegen. Der Text war gesichert. Der Test für die neue Revision schlug auch einzeln mit `expected 'R' not to be 'R'` fehl. Die Vorschau merkt sich jetzt die beim Nachlesen verworfene Revision und erneuert nur diese bei gleicher Eingabe. Alle 20 Fälle in `use-markdown-draft.discard.node.test.ts` bestanden unter Linux, einschließlich der Kontrolle mit einer jüngeren fremden Revision. Der Test steuert die Reihenfolge der Antworten. Ob sie sich im laufenden Fenster so auslösen lässt, bleibt offen.
- Bei der stillen Rückkehr in einen Tab kann die eigene Revision noch ausstehen. Vor 101 war nach „Verwerfen“ und gleichlautender neuer Eingabe die Sicherung leer. Im ersten Versuch mit 101 enthielt sie den Text, trug aber die alte Revision. Kam eine frühere Antwort nach einer fremden Sicherung, fehlte das Angebot der fremden Fassung. Der Wächter ordnet das Verwerfen nun der laufenden Übergabe zu. Die Gegenprobe mit den Stores und dem echten Revisionsvergleich bestand bei erneuter gleicher und anderer Eingabe, ohne weitere Eingabe und mit einer fremden Revision. Der Dateidienst und die Zeitfolge waren nachgebildet.
- Antwortete das Nachlesen mit einem Fehler und wechselte der Nutzer noch einmal den Tab, blieb der neue Text zunächst unter der verworfenen Revision gesichert. Die Gegenprobe scheiterte auch allein. Der Entwurf merkt sich nun beim Feldwechsel, welche Sicherung verworfen wurde. Mit verzögertem Lesefehler bestehen alle vier Gegenproben mit Editor, Tabwechsel und Revisionsvergleich. Bei gleichem oder anderem Text entsteht eine neue Revision, ohne Eingabe entfällt die Sicherung und eine fremde Fassung bleibt zur Auswahl.
- Ging „Verwerfen“ noch der ersten Schreibantwort voraus, konnte die gleiche Eingabe deren alte Revision behalten. Auch eine im Test zwischenzeitlich gesicherte fremde Revision mit denselben Zeichen blieb beim erneuten Schreiben unerkannt. In den Gegenproben unter Linux war die Revision in zwei Fällen gleich. Im dritten fehlte der Schreibkonflikt. Alle drei Fälle scheiterten auch einzeln. Der Wächter ordnet die verspätete Antwort jetzt dem Verwerfen zu. Mit dem Revisionsvergleich des Dateidienstes und nachgebildetem Speicher bestanden die drei Fälle sowie die Proben ohne Eingabe und mit anderem Text.
- Eine weitere Gegenprobe begann mit einer fertig geschriebenen Sicherung. Ein anderer Zugriff hatte sie inzwischen gelöscht oder gleichlautend ersetzt. In zwei weiteren Fällen scheiterte nur die Löschung, einmal erst nach Ablauf der Sicherungsfrist für die neue Eingabe. Unter Linux mit nachgebildetem Revisionsspeicher scheiterten alle vier Fälle auch einzeln. Der Editor merkt sich die verworfene Revision bis zur Antwort. Bei zwischenzeitlicher Änderung prüft er, ob die Sicherung fehlt oder inzwischen jemand anderem gehört. Eine vorgemerkte Eingabe wird auch nach einem Löschfehler gesichert.
- 01.01.2027, Product Manager: Laut [#415](https://github.com/MichaelKayos/Minimap/pull/415) seit dem 29.12.2026 in `main`. Die Kriterien sind noch nicht mit Belegen abgehakt.
