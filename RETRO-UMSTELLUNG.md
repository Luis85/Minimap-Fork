# Retro: von der Factory zu Paketen

26. Dezember 2026 · Vorhaben #369 und #357 · ausgewertet bis 15:00 UTC

Die Umstellung hat sich bisher gelohnt: etwa gleiches Tempo, deutlich weniger Steuerung. Der Vergleich ist ein Hinweis, kein Beweis, die Gründe stehen unter „Grenzen“.

## Was sich geändert hat

| | Factory | Pakete |
| --- | --- | --- |
| Zeitraum (UTC) | 25.12. 10:13 bis 26.12. 09:06 | seit 26.12. 09:32 |
| Beteiligte | Leitung und sieben Fachbereiche in der Cloud | Leitung und Umsetzung in der Cloud, Codex, lokale Sitzung für den Übertrag |
| Zuschnitt | nach Tätigkeit: bauen, zusammenführen, prüfen, freigeben | nach Inhalt: ein Paket gehört einem Agenten |
| Abstimmung | eine Laufdatei je Fachbereich | eine gemeinsame Datei, Teillieferungen auf Branches |

## Signale

| Signal | Factory | Pakete |
| --- | --- | --- |
| Dauer | 22,9 Std. | 5,5 Std. |
| Gebaute Tickets | 54 | 14 (3 übernommen, 11 noch nicht fertig geprüft) |
| Gebaute Tickets je Stunde | 2,4 | 2,5 |
| Kosten der Cloud, Listenpreise | 3.802 $ | 308 $ |
| davon Steuern, Prüfen, Zusammenführen | 1.829 $ (48 %) | 79 $ (26 %) |
| Commits ohne Merges | 1.711 | 112 |
| davon Änderungen an Lauf- oder Koordinationsdateien | 515 (30 %, 22 je Std.) | 41 (37 %, 7 je Std.) |

Der Anteil der Statusmeldungen an den Commits ist nicht gesunken, nur ihre Zahl je Stunde.

## Was gut lief

- **Prüfung mit frischem Blick.** Sie fand Fehler, die kein Test gemeldet hatte, etwa beim Abmelden am Mac und beim Beenden unter Linux.
- **Teillieferungen.** Die Leitung prüft, während weitergebaut wird.
- **Eine gemeinsame Datei.** Direkte Nachrichten kamen zwischen den Sitzungen oft nicht an; Dateien im Repository tun es.
- **Laufende Verbesserung.** Zwölf Vereinbarungen am ersten Tag, jede mit einem Anlass. Als hilfreich belegt ist bisher eine.

## Reibung

- **Windows lief erst ganz am Ende mit** (Prozess). 41 rote Tests auf einmal; `minimap serve` startete unter Windows gar nicht, und keine Prüfliste nannte es. Der Übertrag wurde angehalten, neu geschnitten und neu freigegeben.
- **macOS hat noch niemand geprüft** (Umgebung). Es fehlt ein Rechner.
- **Zu viele Schreiber auf einem Rechner** (Umgebung). Typprüfungen und `check:push` brachen am Speicher ab.
- **Drei Regeltests waren über mehrere Lieferungen rot** (Werkzeug). `check:push` führt nur einen Teil davon aus.
- **Ein roter Test erst nach dem Zusammenführen** (Prozess). Gezielte Läufe trafen `entry.test.ts` nicht.
- **Der Übertrag braucht mehrere Freigaben** (Prozess). Um 14:41 UTC lag der fertige Stand noch nicht im Hauptprojekt.

## Verbesserungen

| # | Verbesserung | Zuständig | Stand |
| --- | --- | --- | --- |
| 1 | Jede Lieferung nennt, auf welchem System nichts geprüft ist | alle | gilt |
| 2 | Vor jeder Lieferung alle Regeltests | alle | gilt |
| 3 | Höchstens zwei Schreiber je Rechner | Umsetzung | gilt |
| 4 | Der Übertrag nennt die E2E-Dateien zu allem, was neu ist | Leitung | gilt |
| 5 | Jedes Paket einmal unter Windows, bevor es übernommen wird | offen | Entscheidung des Nutzers |
| 6 | macOS gesammelt je Meilenstein | offen | braucht einen Mac |
| 7 | Nach drei weiteren Paketen noch einmal vergleichen, mit geprüften Tickets | Leitung | geplant |

## Grenzen des Vergleichs

- Die Factory hat Prozess, Leitstand und viele Entscheidungen erst aufgebaut; die Pakete nutzen beides.
- Die Kosten von Codex und der lokalen Sitzung fehlen. Drei der 14 Tickets hat Codex gebaut.
- Zwei der elf Tickets aus Paket 03 waren in der Factory schon begonnen.
- Tickets sind verschieden groß, und die zweite Phase ist kurz.
