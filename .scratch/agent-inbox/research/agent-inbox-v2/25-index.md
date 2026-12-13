# 25 · Lokalen Suchindex vermessen

12.12.2026 · [Ticket](../../issues/25-v2-suchindex-vermessen.md) · [Q123, Q124, Q180](../../specs/agent-inbox-v2.md) · [Messplan](../../specs/inbox-v2-lieferplan.md#messplan)

## Entscheidung

Für 10.000 Nachrichten eine lokale, normalisierte Suchprojektion je Nachrichten-ID in einem Worker aufbauen. Änderungen ersetzen oder entfernen die betroffenen Einträge. Inhaltliche Grundlage sind die gelesenen Nachrichten und ihre erlaubten Metadaten. Der abgeleitete Index erhält keine Transkripte, löst keine Zustellung aus und kann verworfen werden. Suchanfragen überholen veraltete Anfragen, der Aufrufer verwirft veraltete Antworten. Feldoperatoren wie `from:` im Produkt gegen die zugehörigen Felder prüfen, damit Text im Nachrichtenkörper keine Metadaten vortäuscht.

Die Map liefert in diesem kleinen Bestand trotz linearem Durchlauf kürzere Suchzeiten, braucht weniger Zeit zum Aufbau und erzeugt keine weitere dauerhafte Kopie von Nachrichtentexten. Für deutlich größere Verläufe oder längere Nachrichten neu messen. Eine zweite lokale SQLite-Datei mit FTS5 bleibt eine Alternative, wenn der Aufwand für den Durchlauf dominiert.

## Vergleich

- Reproduktion aus der Projektwurzel mit `node .scratch/agent-inbox/research/agent-inbox-v2/25-index.mjs`. [Messprogramm](25-index.mjs) und [alle Einzelwerte](25-windows.jsonl). Es werden nur synthetische Daten und für SQLite eigens angelegte temporäre Dateien verwendet.
- Windows 11 Pro 10.0.26300, Intel Core Ultra 9 185H (22 logische Prozessoren), 65.000 MiB RAM gerundet, PC811 SED SK hynix 1024 GB SSD. Windows x64, Node 24.20.0, SQLite 3.53.4, Basis e31303e0. Nebenlast durch Paketbau, keine CPU-Isolierung.
- 100 Unterhaltungen mit je 100 Nachrichten. Felder für Inhalt, Titel, Absender, Empfänger, Referenz, Zustand, Nachrichtentyp, Archiv und Artefaktpfad. Normalisierung auf NFC und Kleinschreibung. Identische Teilstringsuchen einschließlich häufiger Treffer, ID, Pfad, Entscheidung und eines Suchworts mit zwei Zeichen. [SQLite FTS5 mit Trigrammen](https://sqlite.org/fts5.html#the_trigram_tokenizer) arbeitet mit Phrasen, bei weniger als drei Zeichen nutzt der Versuch `instr`. [DatabaseSync](https://nodejs.org/docs/latest-v24.x/api/sqlite.html) läuft nur im getrennten Messprozess.
- 20 Paare in wechselnder Reihenfolge. Pro Strategie und Paar ein frischer Prozess. Zuerst Aufbau samt Projektion, danach im selben Prozess den Index schließen und aus derselben Quelle neu aufbauen. Neue SQLite-Datei je Aufbau. Bei allen 80 Durchläufen stimmen die SHA-256-Prüfsummen der geordneten Trefferlisten überein.
- Pro Aufbau zehn Abfragen in fester Reihenfolge, dreimal. Erstsuche ist die erste Abfrage, warm sind die letzten zwei Serien (400 Messungen je Tabellenzeile). Das Skript misst jeweils bis zur vollständigen ID-Liste. Zeiten in ms, Median und p95 per Nearest Rank. Die Rohdatei führt `trial`, `strategy`, `first` und `rebuild`. Für die Auswertung die jeweiligen Werte aufsteigend sortieren und den Eintrag mit Rang ⌈n × p⌉ lesen.

| Strategie | Aufbau Median / p95 | Erstsuche p95 | Warm Median / p95 | Warm Maximum | RSS Median MiB |
|---|---:|---:|---:|---:|---:|
| Map Erstaufbau | 41,707 / 106,909 | 5,405 | 2,176 / 7,214 | 155,240 | 81,28 |
| Map Wiederaufbau | 29,301 / 145,821 | 19,656 | 1,957 / 6,091 | 159,467 | 87,49 |
| FTS5 Erstaufbau | 924,739 / 1.130,173 | 5,425 | 7,280 / 34,098 | 159,510 | 83,10 |
| FTS5 Wiederaufbau | 880,379 / 1.403,597 | 5,222 | 6,789 / 34,376 | 164,831 | 87,40 |

[RSS](https://nodejs.org/docs/latest-v24.x/api/process.html#processmemoryusage) erfasst den ganzen Prozess. Nach dem Erstaufbau und expliziter Speicherbereinigung stieg der Wert gegenüber dem Ausgangspunkt im Median um 8,50 MiB bei der Map und 10,32 MiB bei FTS5. Der RSS beim Wiederaufbau enthält auch reservierten Speicher aus dem ersten Lauf. Die SQLite-Datei belegte 9.617.408 Byte, die Map keine Datei.

## Grenzen

Die Projektion simuliert den Zustand nach Markdown-Lesen und Validierung. Die Abfragen enthalten beispielhafte Feldwerte, keinen Operatorparser. Kein physischer Kaltstart mit geleertem Betriebssystemcache. Dateizugriff auf die Originale, inkrementelle Pflege, IPC, Hervorhebung und sichtbare Treffer gehören zur Integrationsmessung. Einzelne Suchen lagen über 150 ms. Die reinen Suchzeiten lassen keine Aussage zur vollständigen UI-Latenz oder zu macOS zu. Kein Abbruch im Messlauf.
