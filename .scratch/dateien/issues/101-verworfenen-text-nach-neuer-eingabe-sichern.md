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
