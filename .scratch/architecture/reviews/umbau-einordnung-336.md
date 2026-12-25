# Befunde: Einordnung nach #336

Geprüft und gegengeprüft am 25. Dezember 2026. Branch `pr-369/einordnung-336`, Commit `b03b8181c7eb8dce8250aef7953503124050c847`, ersetzt `pr-369/einordnung-284`. Nur Dokumente. **Kein P0, kein P1.** EIN284-1 bis 5 und KERN33-9 sind weg. 625 Regeltests grün; Spur 28 von 28 Anforderungen mit Ticket.

**Offen vor dem Merge:** E287 und E288 nennen Antworten des Nutzers (`azure-backlog-agent`, `azure-pull-requests-agent`), die im Leitstand unter `answers` nicht stehen. Die Quelle im Chat ist beim Art-Director erfragt.

Alle Befunde: owner art-director.

| Befund | Stufe | Regel | Beleg |
| --- | --- | --- | --- |
| EIN336-1 | P2 | Ein Kriterium muss den Fehler finden, den es verhindern soll | agenten-zugriff/67: `powerMonitor` `shutdown` schiebt nur mit `preventDefault()` auf (electron.d.ts 45.7.0, Zeilen 11711–11715). Das Ticket nennt das nicht, der Fake bliebe grün |
| EIN336-2 | P2 | Ein Ticket beschreibt den Stand richtig | agenten-zugriff/67 und Kommentar in 33: Bekommen CLI und Kern SIGTERM zugleich, zählt der Kern zwei Bitten und endet sofort, auch mit laufender Session. Am Code von `agenten-zugriff-33` nachgestellt, systemd nicht. Der Dienst fehlt in Tabelle und Kriterien, sein Verhältnis zu E263 ist offen |
| EIN336-3 | P2 | Folgerungen sind als solche gekennzeichnet | Plan, Absatz „Lebensdauer“: „Das Ende einer SSH- oder Textsitzung zählt dabei als geschlossenes Terminal“ steht als feste Regel, 67 nennt es „nicht eigens gefragt“ |
| EIN336-4 | P2 | Offenes wird genannt (A25, E284) | agenten-zugriff/64: Kriterien 1 und 2 nennen nur das Abmelden; U-A25 sagt nicht, dass macOS offen ist |
| EIN336-5 | P2 | Ein neues Kriterium hat ein Paket, das es baut | geteilte-domaene/17, Kriterien 3 und 6: main-336 lehnt Akten der Fassung 4 im Kit mit `unsupported-version` ab (`scripts/project-kit/pull-requests.ts:131`), niemand ist eingeteilt |

Nicht erprobt: echtes Abmelden oder Herunterfahren auf einem System, ein Lauf unter systemd. Nicht nachgezählt vom Gegenprüfer: die Vertragssummen 661/77, 675/79, 663/77 und die Zahl 108.
