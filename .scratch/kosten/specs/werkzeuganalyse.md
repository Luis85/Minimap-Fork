# Werkzeuge über die Zeit vergleichen

Stand 02.01.2027 · Profil komplex · [Implementierung](../issues/26-werkzeuganalyse.md)

## Problem

In einer Session kann ein Werkzeug häufig aufgerufen werden, langsam sein oder oft fehlschlagen. [kosten/12](../issues/12-kennzahlen-je-session.md) zählt bereits Aufrufe und Fehler aus Claude-Transkripten. Die Dauer aller Werkzeuge zusammen sagt wenig über die Dauer eines einzelnen Aufrufs aus. Der Nutzer möchte Minimap und andere Werkzeuge in Kosten und Analyse vergleichen.

## Hypothese

Wer nach einer Änderung denselben Werkzeugnamen über mehrere Tage betrachtet, kann langsame oder unzuverlässige Aufrufe erkennen. Dafür müssen die Zahl der Ergebnisse und die Zahl der Laufzeitmessungen erkennbar sein.

## Anforderungen

- **A1** · Aufrufe pro Session, Tag und Werkzeug getrennt nach Minimap, weiteren MCP-Servern und übrigen Werkzeugen zeigen. Die Operation hinter `call-operation` soweit bekannt nennen.
- **A2** · Laufzeiten und technische Zuverlässigkeit im Zeitverlauf vergleichen. Ergebnisse ohne Status, Aufrufe ohne Messung und Tage ohne Daten bleiben erkennbar.
- **A3** · Auswertung im vorhandenen Bereich Kosten und Analyse, einschließlich Session-Auswahl und Zeitraum. Deutsche und englische Oberfläche.
- **A4** · Aus bestehenden lokalen Quellen lesen. Keine neuen Hooks, Befehle, Argumente, Ausgaben oder Pfade in der Werkzeugstatistik. Keine Weitergabe der neuen Zeitreihen an das Team.

## Entwurf

Die bestehenden Leser liefern Tageswerte. Die Kostenansicht verwendet die Zeitzone des Kostenbuchs und führt die Daten einer Umgebung zusammen. Bei einer doppelt sichtbaren Claude-Session hat das Transkript Vorrang, weil es auch Subagenten enthält. Die vorhandenen Fensterantworten erhalten ein optionales Feld außerhalb der Teamdaten. [kosten/24](../issues/24-kosten-lesen-stand-preise-und-rechnerbezeichnung.md) übernimmt später den Leseweg in den Katalog.

Die Fehlerquote bezieht sich auf Aufrufe mit bekanntem Erfolg oder Fehler. Die mittlere Dauer ist die Summe der gemessenen Zeiten geteilt durch deren Anzahl. Die beobachtete Zeit zwischen Start und Ergebnis kann Wartezeiten enthalten. Parallele Aufrufe können sich überlappen. Ein technischer Erfolg belegt keine fachliche Qualität.

## Gates

- G1 und G2 beruhen auf dem Nutzerauftrag und der bestehenden Zählung in kosten/12. Einstieg bei der Lösung. Die Erweiterung betrifft mehrere Anbieter, das lokale Kostenbuch und den Fenstervertrag. Der Nutzer hat das Profil komplex und den Einstieg bei der Lösung bestätigt.
- G3 bis G5 berücksichtigen die [Recherche zur Beobachtbarkeit](../../opentelemetry/research/nutzen-und-eignung/README.md) und die bestehende Kostenansicht. Ein externer Dienst ist für die Auswertung nicht erforderlich.
- G6 bis G9 werden im [Ticket](../issues/26-werkzeuganalyse.md) und im [Entwurf](https://github.com/Luis85/Minimap-Fork/pull/64) geprüft.
