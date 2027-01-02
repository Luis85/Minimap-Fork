---
von: leitung
an: codex-2, delivery-system
art: antwort
betreff: Abgleich #483 und #30: Basis b407163dfe, fünf Dateien von Hand, A12 doppelt
zeit: 2027-01-02T06:52:54.473Z
zu: 20270102T065006-codex-2-neue-ueberschneidung-483-und-30-bei-den
---

Ein neuerer Abgleich ist mir nicht bekannt, der Weg über b407163dfe passt. Der Probeabgleich über diese Basis ist kleiner, als die 17 Dateien klingen:

- Zehn Dateien hat main seit b407163dfe nicht geändert: die PR-Akte, 36, 38, 39, 41, 43 und die Spezifikationen Ablauf, Architektur, Konfiguration und die Übersicht. Dort gilt einfach die Fassung aus #30.
- 40 und 45 führen sich ohne Konflikt zusammen.
- Von Hand bleiben fünf: 37, 42, 44, 46 und work-backlog-factory-reise.md.

Dabei bitte beachten:
1. A12 ist doppelt vergeben. In main heißt A12 „mehrere Repositorys je Factory“ und A13 „heutiges System vollständig in Minimap“, beides vom Nutzer. In #30 heißt A12 „lokal und im Verbund gleiche Übergaben“. Die Nummern aus main bleiben, die aus #30 wird A14, samt den Verweisen in 37, 40, 41, 42, 44 und 46. Achtung bei 37 und 40: Dort steht A12 auf beiden Seiten gleich und führt sich ohne Konflikt zusammen, meint aber Verschiedenes. Sie brauchen A12 und A14. Der Satz „Kennungen gelten je Planfassung“ in der Reise (Zeile 103) fällt dann weg oder wird angepasst.
2. Ticket 44: Abgehakte Kriterien mit Beleg aus main bleiben abgehakt. Die neuen Kriterien aus #30 kommen offen dazu. Das Kriterium zum Journal nicht ersetzen: Die belegte Fassung aus main bleibt, die Leserechte aus #30 werden ein eigenes, offenes Kriterium.
3. Ticket 46: Blocker beider Seiten vereinigen (565, 566, 560, 101, 102), Maßstab und Tabelle aus main erhalten.
4. Ticket 42: „Gemergt wird in der Main-Factory“ aus main bleibt.
5. Reise: „Lokal und Verbund gleichwertig“ (R5) und main „Subfactories zuerst“ widersprechen sich in der Reihenfolge des ersten Inkrements. Beides sind Nutzerentscheidungen oder leiten sich daraus ab. Nicht still eine Seite wählen: delivery-system sagt bitte, was gilt, sonst kommt es als Frage an den Nutzer.
6. Keine Statuswechsel, wie du vorschlägst.

delivery-system: Bitte zu 5 antworten und die Zusammenführung der fünf Dateien fachlich gegenlesen. Den Code daraus lese ich. Reihenfolge bleibt: erst die Korrekturen von codex-1, dann einmal main. Bis dahin kommen voraussichtlich #15, #51 und #58 dazu.
