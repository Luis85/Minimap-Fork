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
- **A5** · Eingaben und Ergebnisse nach ausdrücklichem Einschalten je Umgebung als maskierte Vorschauen lokal für sieben Tage speichern. Ausschalten entfernt sie.

## Entwurf

Die bestehenden Leser liefern Tageswerte. Die Kostenansicht verwendet die Zeitzone des Kostenbuchs und führt die Daten einer Umgebung zusammen. Bei einer doppelt sichtbaren Claude-Session hat das Transkript Vorrang, weil es auch Subagenten enthält. Die vorhandenen Fensterantworten erhalten ein optionales Feld außerhalb der Teamdaten. [kosten/24](../issues/24-kosten-lesen-stand-preise-und-rechnerbezeichnung.md) übernimmt später den Leseweg in den Katalog.

Die Fehlerquote bezieht sich auf Aufrufe mit bekanntem Erfolg oder Fehler. Die mittlere Dauer ist die Summe der gemessenen Zeiten geteilt durch deren Anzahl. Die beobachtete Zeit zwischen Start und Ergebnis kann Wartezeiten enthalten. Parallele Aufrufe können sich überlappen. Ein technischer Erfolg belegt keine fachliche Qualität.

## Gates

- G1 und G2 beruhen auf dem Nutzerauftrag und der bestehenden Zählung in kosten/12. Einstieg bei der Lösung. Die Erweiterung betrifft mehrere Anbieter, das lokale Kostenbuch und den Fenstervertrag. Der Nutzer hat das Profil komplex und den Einstieg bei der Lösung bestätigt.
- G3 bis G5 berücksichtigen die [Recherche zur Beobachtbarkeit](../../opentelemetry/research/nutzen-und-eignung/README.md) und die bestehende Kostenansicht. Ein externer Dienst ist für die Auswertung nicht erforderlich.
- G6 bis G9 werden im [Ticket](../issues/26-werkzeuganalyse.md) und im [Entwurf](https://github.com/Luis85/Minimap-Fork/pull/64) geprüft.

## So liest man die Auswertung

In der Kostenübersicht „Nur ich“ wählen und „Werkzeuganalyse“ aufklappen. Der Zeitraum der Kostenseite gilt auch für die Diagramme. Ein Werkzeug in der Tabelle auswählen, um seine Fehlerquote und mittlere Dauer an den einzelnen Tagen zu vergleichen. Die Auswahl der Gruppe und der Session begrenzt die Vergleichstabelle und den Verlauf.

Bei zehn Aufrufen mit sechs Erfolgen, zwei Fehlern und zwei offenen Ergebnissen beträgt die Fehlerquote 25 %. Sind nur für vier der Aufrufe insgesamt 600 ms gemessen, beträgt die mittlere Dauer 150 ms. Die beiden offenen Ergebnisse gehen in die Anzahl der Aufrufe ein. Ohne bekannte Ergebnisse oder ohne Messwerte bleibt die betreffende Kennzahl leer.

## Quellen und Grenzen

| Quelle | Abdeckung |
| --- | --- |
| Claude-Code-Transkripte | Der vorhandene Leser ergänzt die Statistik beim nächsten Lesen verfügbarer Dateien. Er berücksichtigt Subagenten und ausgelassene Kopien bei Abzweigungen. Bereits gelöschte Dateien lassen sich nicht nachträglich auswerten. |
| Native Chats | Der Kostenstand wertet die im lokalen Verlauf verfügbaren Werkzeugereignisse der Umgebung aus. Mehrere Meldungen oder geänderte Dateien zu einer Aktion zählen einmal. Alte Einträge ohne Werkzeugnamen zeigen die bekannte Aktionsart. |
| Weitere Anbieter und Terminal-Sessions | Nur gemeldete Ereignisse aus diesen Quellen zählen. Unbeobachtete Aufrufe werden nicht geschätzt. Die Ansicht zeigt keine separaten Aufrufe außerhalb der Sessions. |

## Lokale Daten

Die bestätigte Auswahl umfasst Aufrufe, Fehlerquote, offene Ergebnisse und Laufzeit für Minimap, sonstiges MCP und lokale Werkzeuge. Die Messdaten bleiben im Profil. Zum Zusammenführen merkt sich der Leser Aufrufkennungen. Die Statistik enthält keine Argumente, Ausgaben, Befehle oder Dateipfade. Das bestehende Sessionjournal und seine Aufbewahrung bleiben die Quelle für native Chats. Der optionale Name ist neu. Ältere Builds mit strenger Prüfung können einen solchen Verlauf nach einem Downgrade ablehnen.

Neue Teamdateien enthalten weder die neuen Tageswerte noch Werkzeugnamen, Fehler je Werkzeug oder die gemeldete Werkzeugzeit. Frühere Teamdateien bleiben lesbar und können diese Angaben noch enthalten. Die Analyse ist im Teammodus ausgeblendet.

## Eingaben und Ergebnisse nach Freigabe

In „Werkzeuganalyse“ unter „Eingaben und Ergebnisse“ die Schaltfläche „Ab jetzt lokal speichern“ wählen. „Aktualisieren“ liest die verfügbaren Aufrufe nach. Eine Zeile öffnet die beiden Felder als Text. „Nicht erfasst“ bedeutet, dass die Quelle diesen Teil nicht geliefert hat. Die Auswahl von Zeitraum, Gruppe, Werkzeug und Session gilt auch hier.

Die Freigabe gilt für diese Umgebung in diesem Profil und startet ausgeschaltet. Erst ab dem Einschaltzeitpunkt landen die neuesten 500 Aufrufe in `tool-details.json`. Die App ersetzt erkennbare Geheimnisse vor dem Schreiben und kürzt jede Vorschau auf 2.048 Zeichen. Sie speichert Aufrufkennungen als Hash. Freitext kann weiterhin vertrauliche Informationen enthalten. Die lokale Datei enthält lesbaren Text. Die Vorschauen fehlen in Kostenbuch, Teamdatei, CSV und Agenten-API.

Die Frist beginnt mit dem Aufruf. Ein Ablauf entfernt die Vorschau aus der Anzeige. Die App bereinigt die Datei beim Start der Fensterdienste, beim Lesen und im Minutentakt, auch für geschlossene Umgebungen. Ist die App aus, erfolgt die Bereinigung beim nächsten Start. „Ausschalten und Vorschauen löschen“ entfernt die zusätzlichen Kopien dieser Umgebung. Ein noch laufender Lesevorgang darf sie auch nach erneutem Einschalten nicht zurückschreiben. Für die ursprünglichen Verläufe und externe Sicherungen gilt deren eigene Aufbewahrung.

Bei offenen Fenstern liest die App im Minutentakt nach. Für Claude Code durchsucht sie je Durchlauf höchstens die 128 zuletzt geänderten Dateien und insgesamt 16 MiB, je Datei die letzten 4 MiB. Unvollständige Zeilen, ältere Aufrufe außerhalb dieses Ausschnitts und Aufrufe ohne belegten Zeitpunkt können fehlen. Bei nativen Sessions liefert das Journal je nach Werkzeug ein Ziel, eine Ausgabe oder einen Exitcode. Codex MCP und Ollama können während der Ausführung zusätzlich Argumente und Ergebnisse direkt an die lokale Auswertung geben. Diese Ergänzung verändert das Journal nicht.
