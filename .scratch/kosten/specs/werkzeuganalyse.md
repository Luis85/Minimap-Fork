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
- **A6** · Aus denselben Fakten eine reproduzierbare JSON-Datei und lesbare Seiten für Agenten erzeugen. Vorschauen brauchen je Export und für Agenten getrennte Freigaben. Die Anwendung leitet keine Absichten oder Ersatzvorschläge ab.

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

Die Freigabe gilt für diese Umgebung in diesem Profil und startet ausgeschaltet. Erst ab dem Einschaltzeitpunkt landen die neuesten 500 Aufrufe in `tool-details.json`. Die App ersetzt erkennbare Geheimnisse vor dem Schreiben und kürzt jede Vorschau auf 2.048 Zeichen. Sie speichert Aufrufkennungen als Hash. Freitext kann weiterhin vertrauliche Informationen enthalten. Die lokale Datei enthält lesbaren Text. Die Vorschauen fehlen in Kostenbuch, Teamdatei und CSV. Für die Agenten-API ist eine zweite Freigabe nötig.

Die Frist beginnt mit dem Aufruf. Ein Ablauf entfernt die Vorschau aus der Anzeige. Die App bereinigt die Datei beim Start der Fensterdienste, beim Lesen und im Minutentakt, auch für geschlossene Umgebungen. Ist die App aus, erfolgt die Bereinigung beim nächsten Start. „Ausschalten und Vorschauen löschen“ entfernt die zusätzlichen Kopien dieser Umgebung. Ein noch laufender Lesevorgang darf sie auch nach erneutem Einschalten nicht zurückschreiben. Für die ursprünglichen Verläufe und externe Sicherungen gilt deren eigene Aufbewahrung.

Bei offenen Fenstern liest die App im Minutentakt nach. Für Claude Code durchsucht sie je Durchlauf höchstens die 128 zuletzt geänderten Dateien und insgesamt 16 MiB, je Datei die letzten 4 MiB. Unvollständige Zeilen, ältere Aufrufe außerhalb dieses Ausschnitts und Aufrufe ohne belegten Zeitpunkt können fehlen. Bei nativen Sessions liefert das Journal je nach Werkzeug ein Ziel, eine Ausgabe oder einen Exitcode. Codex MCP und Ollama können während der Ausführung zusätzlich Argumente und Ergebnisse direkt an die lokale Auswertung geben. Diese Ergänzung verändert das Journal nicht.

## Der Datensatz für eigene Untersuchungen

„JSON exportieren“ öffnet den Speicherdialog. Die Datei enthält die aktuelle Auswahl. „Vorschauen einschließen“ gilt nur für diesen Exportversuch. Die Datei bleibt nach dem Ausschalten und nach Ablauf der sieben Tage erhalten. Sie kann sensible Angaben enthalten. Wer sie mit den Dateiwerkzeugen einer Umgebung öffnen möchte, muss sie bewusst dort speichern. `files.read` kann große Texte abschneiden. Für größere Datenmengen gibt es die Seiten von `analytics.read`.

Das Schema `minimap.tool-dataset.v1` enthält keine Erstellungszeit. Dieselben Daten mit demselben Bezugsdatum, derselben Zeitzone und denselben Filtern ergeben dieselbe Reihenfolge und dieselben Bytes. Bei „Alles“ sind die Tagesgrenzen offen. Der Erfassungszeitpunkt eines Einzelaufrufs ist in Unix-Millisekunden angegeben.

| Feld | Inhalt und Grenzen |
| --- | --- |
| `period`, `filters` | Bezugsdatum, Zeitzone, Tagesgrenzen, Zeitraum, Gruppe, Session und Werkzeug. |
| `daily` | Tageswerte nach Session, Anbieter und Werkzeug. `calls`, `succeeded`, `failed`, `timed` und die Summe `durationMs`. Unbekannte Ergebnisse sind die Differenz zwischen allen und abgeschlossenen Aufrufen. |
| `sessions` | Für passende lokale Claude-Transkripte die Token und Antworten je Tag, Modell und Aufwand, getrennt nach Hauptsession und Subagenten. `wholeSession` beschreibt die gesamte Session mit Laufzeit, Modellzeit, Turns und Verdichtungen, auch bei eingeschränktem Zeitraum. Die Zeiten können sich überlappen. Das sind keine isolierten CPU- oder UI-Messungen der App. |
| `previewCoverage`, `previews` | Optionale, unvollständige Stichprobe. Je Aufruf Kennung, Werkzeug, Anbieter, Session, beobachteter Zeitpunkt, technischer Ausgang und, soweit belegt, Quelle, Turn, Subagent, Modell, Ende, Dauer, Herkunft der Dauer, maskierte Eingabe und Ergebnis. Die IDs für Turn, Aufruf und Subagent sind Hashwerte. Fehlende Werte sind unbekannt. Die Antwort von `analytics.read` wird nicht selbst als Vorschautext übernommen. |

Die echte Katalogsuche heißt `search-catalog`. Bei diesem Werkzeug und der Schreibweise `catalog-search` enthält die maskierte Eingabe soweit verfügbar das Feld `query`. Vor dem Kürzen der Antwort liest Minimap die Treffer aus `operations` und `more`. `catalog.total` zählt alle gemeldeten Einträge. `catalog.hits` nennt bis zu 50 lokal bekannte Kennungen in Antwortreihenfolge. Unbekannte Kennungen werden ausgelassen. Nur eine belegte leere Liste hat null Treffer. Bei fehlender, beschädigter oder nicht verstandener Antwort fehlt `catalog`.

Für die Untersuchung die Aufrufe derselben Session, desselben Anbieters und desselben Subagenten nach `at` betrachten. Gleichzeitige Aufrufe sind nach Kennung sortiert. Die Reihenfolge bei Gleichstand belegt keinen zeitlichen Vorrang. Ein nachfolgender Trefferaufruf beweist weder einen kausalen Zusammenhang noch die fachliche Qualität der Suche. Eine explizite Zweckangabe im Werkzeugargument kann einen Grund belegen. Die Anwendung ergänzt keine vermuteten Motive, Ersatzwerkzeuge oder Bewertungen.

## Analytics über MCP

Die Operation `analytics.read` nutzt ab `see` ausschließlich die vom Tor bestimmte Umgebung. Es gibt keine Dateipfade oder Umgebungswechsel als Argument. Agenten können die Freigabe nicht über diese Operation ändern. Der Dienst liest die eigenen Messwerte ohne Teamdatei. Über das MCP-Werkzeug `call-operation` lautet die Eingabe für die letzten sieben Tage beispielsweise

```json
{"operation":"analytics.read","input":{"section":"daily","group":"minimap","range":7}}
```

Die Abschnitte heißen `daily`, `sessions` und `previews`. Optional sind `range` (7, 30 oder `"all"`), `group` (`minimap`, `mcp`, `ordinary`, `all`), `session` und `selected` für einen exakten Werkzeugnamen. Für Folgeaufrufe dieselben Filter beibehalten, `snapshot` übernehmen und `nextOffset` als `offset` senden. Ohne `nextOffset` ist der Abschnitt vollständig. Der Dienst hält bis zu acht Stände für jeweils fünf Minuten vor. Ein Stand gilt für alle Abschnitte derselben Auswahl. Bei `stale-snapshot` den Abschnitt neu beginnen. Für die Vorschauen bleiben nur die Fingerabdrücke der Seitenzeilen im Zwischenspeicher.

„Vorschauen für Agenten freigeben“ gilt für alle gespeicherten Vorschauen dieser Umgebung und alle berechtigten Leser. Inhalte können dadurch an Modellanbieter gelangen. Ohne Freigabe und nach Widerruf gilt `previews-not-shared`, auch für Folgeseiten. Ausschalten der lokalen Aufzeichnung entfernt auch die Freigabe. Bereits empfangene Daten lassen sich nicht zurückrufen. Ein neuer Aufruf kann selbst in die Messwerte eingehen.

### Gemeinsamer Lesestand ab API 1.31

`analytics.describe` erklärt Quellen und Grenzen. `analytics.snapshot` friert alle Rubriken für dieselbe Auswahl ein. Auch jede erste Seite von `analytics.read` liefert diese Kennung. Mit ihr lassen sich die Abschnitte wechseln. Auf Folgeseiten müssen Umgebung und Auswahl gleich bleiben. Der Dienst legt keine zweite Kopie der Vorschauinhalte an. Die Freigabe und die noch vorhandenen Zeilen prüft er beim Abruf erneut. Die Auswahl der Sitzungswerte hängt nicht von der Vorschaufreigabe ab.

Für Einzelereignisse zählt die Aufrufkennung. Für bereits aggregierte Tageswerte hat das Claude-Transkript innerhalb desselben Tages, derselben Session und desselben Werkzeugnamens Vorrang. Innerhalb eines solchen Summenwerts lassen sich teilweise Überschneidungen nicht rekonstruieren.

### Technische Ereignisse und Agenten

**A7** · Technische Einzelaufrufe und explizite Verbindungen über den gemeinsamen Stand lesen. **A8** · Das Zeitfenster je Umgebung auf 1 bis 3650 Tage oder ohne Zeitlimit stellen. **A9** · Katalog und Laufzeitmessungen ohne automatische Bewertung untersuchen.

Die technische Auswahl liest vorhandene Verläufe unabhängig von Vorschauen. Sie reicht normalerweise 30 Tage zurück. Ohne Zeitlimit gelten weiterhin die Verfügbarkeit der Quellen und die Lesegrenzen der Transkripte. Eine Änderung der Frist ändert die Sicht auf die ursprünglichen Anbieterdateien. Sie löscht diese Dateien nicht. Die zuletzt gespeicherte Frist gilt beim nächsten Abruf auch ohne Fenster.

`analytics.read` liefert unter `calls` die verfügbaren technischen Aufrufe, unter `agents` die belegten Zuordnungen je Aufruf. `analytics.trace` nimmt die Kennung eines Aufrufs als `call`. Es verbindet Aufrufe desselben Anbieters bei gleicher Delegation oder innerhalb derselben Session beim selben Akteur und Turn. Ein fehlender Bezug bleibt offen. Bei parallelen Aufrufen gehören wiederholte Verbrauchswerte zur selben Nachricht bzw. zum selben Turn und zählen nur einmal. Die Frist der Vorschauen bleibt bei sieben Tagen.

### Laufzeiten

`analytics.read` mit `section=spans` liefert beobachtete Messintervalle. Die Messung endet beim Abschluss einer Operation oder beim Ende der beobachteten Phase. Die Dauer stammt aus der monotonen Uhr. Ein Intervall kann weitere Intervalle enthalten und überlappen. Ihre Summe ergibt daher keine Gesamtlaufzeit. Versionsfelder stehen nur bei bekanntem Wert zur Verfügung. Derselbe Zeitbereich und die Sessionauswahl gelten für Laufzeiten, die Werkzeuggruppe und der Werkzeugname nur für Werkzeugdaten.

Maximal 2048 Intervalle liegen im lokalen Profil. Das Zeitfenster der Umgebung gilt zusätzlich. Ein separater Autopilot-Prozess misst im Arbeitsspeicher. Er überschreibt keine Messungen der laufenden App.

### Katalog

`analytics.read` mit `section=searches` nennt die beobachteten Suchen. Unter `search` stehen Gesamtzahl, bekannte Treffer, Rang und Schemaumfang. Eine fehlende Antwort belegt keine leere Trefferliste. Bei früheren Antworten ohne Punktzahl bezeichnet der Rang die Reihenfolge der beiden Antwortlisten. Neue Antworten enthalten die Bewertungszahlen der Suche sowie einen Index mit der damaligen Sicht. `catalog.at` erhält die Aufrufkennung als `call`, dieselben Filter und den Snapshot. Fehlt `available`, war die Sicht nicht kompatibel oder unbekannt. Die Sichtbarkeit allein belegt keine Ausführungsberechtigung.

Den maskierten Suchtext gibt es weiterhin nur in der separat freigegebenen Vorschau mit derselben Kennung. Ein Aufruf nach einer Suche ist ein Folgeereignis. Eine bewusste Auswahl oder die Relevanz der Antwort ist damit nicht bewiesen.
