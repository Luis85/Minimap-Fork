# Speicher und Reaktionszeit bei langen Sitzungen

## Handy-Chatbaum in Remote Control

Ausgangspunkt ist #372 auf `6723574bd`. In `src/renderer/src/phone/chat/chat-tree.ts` suchte jeder fertige Auftrag alle Zweige und von hinten die passende Zeile. Selbst ohne Zweige entstanden je Auftrag zwei kurzlebige Listen.

Jetzt gruppiert `branchesIn` die Zweige einmal nach Auftrag. Ein Zeiger läuft nur für Treffer vorwärts. Ohne bekannte Abzweigstelle bleibt der Zweig am Ende. Aufträge außerhalb des geladenen Ausschnitts erhalten keine falsche Zuordnung. `turnAt` findet per binärer Suche das erste Ende strikt hinter der Zeile. Dafür müssen die Zeilen und Auftragsenden aufsteigend geordnet sein. Das stellen `treePage`, `withEarlier`, `withLatest` und `groupHistory` sicher.

### Messung für 250 Aufträge mit je zwei Zeilen

| Zweige | Schlüsselzugriffe vorher | Jetzt | Heap-Zuwachs vorher | Jetzt |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 62.500 | 0 | 81.664 Bytes | 856 Bytes |
| 1 am ersten Auftrag | 62.500 | 4 | 82.184 Bytes | 11.112 Bytes |
| 250 | 62.500 | 999 | 227.216 Bytes | 77.616 Bytes |

Die Zugriffszählung betrachtet nur `branchesIn`. Das Erstellen der Schlüssel im aufrufenden Baustein bleibt unverändert. Der separate Speichervergleich misst direkt vor und nach einem Aufruf, jeweils nach einer Speicherbereinigung. Median aus 25 Läufen nach zehn Aufwärmläufen unter Node 24.22.3 auf Linux. Die Werte hängen von der Laufzeitumgebung ab und beschreiben keinen dauerhaften Speichergewinn im Browser. Beim Folgen des Chatendes bleiben bis zu 500 Einträge im Ausschnitt. Größere Beispiele bilden den Fall nach mehrfachem Nachladen ab.

```sh
mkdir -p artifacts/tmp
git show 6723574bd:src/renderer/src/phone/chat/chat-tree.ts > artifacts/tmp/chatbaum-372.ts
node .scratch/performance/research/speichernutzung/chatbaum.mjs
node --expose-gc .scratch/performance/research/speichernutzung/heap.mjs --vorher
node --expose-gc .scratch/performance/research/speichernutzung/heap.mjs
```

## Weitere Arbeit am Dateizugriff

Der Schreibpfad läuft synchron im Hauptprozess und seine Kosten wachsen selbst dann, wenn nur ein kurzer Chat aktiv ist. Er bleibt in dieser Änderung unverändert.

`src/main/sessions/native-sessions.ts` sammelt beim Speichern die Einträge aller Sitzungen. `saveNative` in `src/main/adapters/app-data/native-history.ts` ersetzt die Sammlung. Die Aktualisierung liest den bisherigen Inhalt zur Prüfung und schreibt die neue Datei vollständig. Die Bündelung flüchtiger Änderungen in `native-persistence.ts` reduziert die Häufigkeit, lässt aber die Menge pro Vorgang gleich.

[Messung](../research/speichernutzung/messen.mjs) im Projektstamm mit Node 24.22.3 unter Linux wiederholen.

```sh
node --expose-gc .scratch/performance/research/speichernutzung/messen.mjs
```

Je Eintrag eine Nummer und 2.048 ASCII-Zeichen. Nur der erste Text wechselt. Der Versuch ruft die echten Dateifunktionen auf und prüft nach jedem Schreiben den Inhalt. Median aus neun Durchläufen nach einem Aufwärmlauf.

| Einträge | Geschriebene Bytes | Lesen und Ersetzen | Zuwachs im JavaScript-Heap |
| ---: | ---: | ---: | ---: |
| 100 | 209.426 | 4,9 ms | 0,61 MiB |
| 1.000 | 2.094.926 | 20,0 ms | 6,02 MiB |
| 5.000 | 10.478.926 | 88,1 ms | 30,11 MiB |

Beim isolierten Schreiben des ersten Eintrags allein waren es jeweils 2.129 Bytes und rund 0,01 MiB. Dieser Vergleich lässt Index, Migration und Sitzungsvalidierung aus. Der Speicherwert ist die Differenz zwischen direkt nach der Speicherbereinigung und direkt nach dem Schreiben bei noch verfügbarer alter Kopie. Er belegt weder einen dauerhaften Verlust noch den Spitzenverbrauch der App. Zeiten schwanken mit der Systemlast.

## Anforderungen an den Umbau

- **A1** [Messprofil](../issues/13-messprofil.md) vor Änderungen sichern. Hauptprozess, Fenster und Anbieter getrennt ausweisen. Die Summe gemeinsam genutzter Speicherseiten würde den Verbrauch überschätzen.
- **A2** [Verläufe](../issues/14-verlaeufe.md) im Sitzungskern bedarfsgerecht laden. Für die Übersicht reichen Metadaten. Eine dauerhafte Änderung darf keine fremden Nachrichtentexte lesen oder schreiben. Einzeldokumente mit wiederherstellbarem Index und Transaktionen in einer Datenbank anhand derselben Fehlerfälle vergleichen.
- **A3** [Laufende Antworten](../issues/15-antworten.md) im Fenster schrittweise verarbeiten. In `src/renderer/src/sessions/streaming-answer.ts` zerlegt `finishedCuts` bei jedem Aufruf die vollständigen Zeilen des offenen Rests erneut. Bei einem offenen Codeblock wächst dieser Rest bis zum Abschluss.
- **A4** [Anbieterprozesse](../issues/16-anbieter.md) nach dem Schließen eines Projekts beobachten. `src/main/adapters/codex/provider.ts` verwaltet wiederverwendbare Server. Der Pfad über `src/main/app/native-lifecycle.ts` ist mit einem zweiten offenen Fenster zu prüfen. Ob entbehrliche Prozesse bleiben, ist offen.

## Reihenfolge

Nach dem Messprofil zuerst A2 beim Umbau der Sitzungen bearbeiten. A3 kann unabhängig im Fenster erfolgen. A4 erst bei nachgewiesenem Restverbrauch umsetzen. Für jede Änderung denselben Datenbestand auf Basis und Kandidat verwenden, Warmlauf und Kaltstart trennen und die Kosten des erneuten Öffnens mit ausweisen.
