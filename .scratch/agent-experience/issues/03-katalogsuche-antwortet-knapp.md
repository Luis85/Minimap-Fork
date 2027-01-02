---
stage: verify
---

# 03: Die Suche im Katalog antwortet Agenten zuerst knapp

**What to build:** `search-catalog` nennt zu jedem Treffer nur Kennung, einen Satz und das nötige Recht. Schemas kommen erst auf Verlangen und nur für die gewählte Operation.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-164 · Früher: remote-control/460 · Verwandt: 01 (Messung), 02 (Werkzeuge verständlich und sparsam), agenten-zugriff/41 (Katalog nennt den Grund)

## Anlass

Der Nutzer am 30.12.2026: Agenten müssen sich „ohne weiteres und ohne großen token verbrauch“ zurechtfinden (ganzes Zitat in 01). Die Projektleitung hat zugestimmt, diesen Teil aus 02 vorzuziehen.

**Nutzen:** Eine Funktion zu finden kostet einen Bruchteil der Tokens.

## Befund

**Belegt** (gelesen): Bis zu zehn Treffer kommen mit vollem Ein- und Ausgabeschema, weitere nur mit Kennung, zusammen höchstens 128 KB (`shared/agent-api/fixed-tools.ts`). Das gezielte Holen gibt es schon: `catalog.describe` liefert zu einer Kennung Ein- und Ausgabeschema und alle Gründe (`operations/find-out-what-minimap-can-do.ts`). `search-catalog` ist ein festes Werkzeug nur für MCP; die CLI kennt es nicht und nutzt `catalog.list` und `catalog.describe`.

**Gemessen** am 30.12.2026 in Verläufen aus 14 Tagen: 26 Aufrufe, im Mittel rund 15.300 Zeichen je Antwort.

## Abnahmekriterien

- [x] Eine Suche antwortet ohne Schemas, mit Kennung, einem Satz und dem nötigen Recht je Treffer, die besten zuerst.
  - Prüfung: critical · Vertragstest
  - Beleg: test · `fixed-tools.test.ts` (Katalog), „nennt zu einem Wort die passenden mit Kennung, Satz und Recht, ohne Schemas“ und „die mit mehr passenden Wörtern zuerst“; über Endpunkt und stdio `tests/unit/main/app/fixed-tools.test.ts` · 4058a3ce77
- [x] Das Schema einer Operation holt man mit dem vorhandenen `catalog.describe`; ein zweiter Weg entsteht nicht. Die Antwort der Suche nennt diesen Schritt. Das Ausgabeschema kommt dort nur noch auf Verlangen, wenn die Messung das rechtfertigt.
  - Prüfung: critical · Vertragstest
  - Beleg: test · `fixed-tools.test.ts` (`next` nennt `catalog.describe`); `catalog-handlers.test.ts`, „das Schema der Antwort kommt nur auf Verlangen“. Das Schema der Antwort macht im Mittel 61 % einer Beschreibung aus, darum `output: true` · 4058a3ce77
- [x] Die mittlere Antwort auf die häufigsten Suchen hat höchstens ein Fünftel der heutigen Zeichen; Suche und Schema zusammen bleiben ebenfalls darunter, was heute anfällt.
  - Prüfung: critical · Messung vorher und nachher mit denselben Suchen
  - Beleg: test · `fixed-tools.test.ts`, „antwortet im Mittel mit höchstens einem Fünftel der Zeichen“; gemessen über 26 Suchen 1.780 statt 27.207 Zeichen (7 %), mit Beschreibung 2.913 (11 %). Grenze unter Comments · 4058a3ce77
- [x] Gibt es mehr Treffer, steht ihre Zahl da und wie man sie bekommt. Ohne Treffer nennt die Antwort nahe Begriffe.
  - Prüfung: standard · Unit-Test
  - Beleg: test · `fixed-tools.test.ts`, „höchstens zehn; die Zahl aller steht da, und wie man die nächsten bekommt“ und „ohne Treffer nennt sie nahe Begriffe“ · 4058a3ce77
- [x] Was der Aufrufer nicht darf, bleibt so sichtbar oder verborgen wie heute.
  - Prüfung: critical · vorhandene Tests
  - Beleg: test · `search-catalog.test.ts`, `search-catalog-unanswered.test.ts`; nahe Begriffe nur aus dem, was der Aufrufer sieht (`fixed-tools.test.ts`) · 4058a3ce77
- [x] Agenten, die heute die Schemas in der Antwort erwarten, scheitern nicht still: Die Beschreibung des Werkzeugs und die Antwort sagen, wo sie jetzt stehen. Ein Aufruf mit falscher Eingabe nennt weiter das falsche Feld. Die Änderung steht in `docs/breaking-changes.md`.
  - Prüfung: critical · Vertragstest, Durchsicht
  - Beleg: test · `fixed-tools.test.ts`, „das Werkzeug sagt selbst, wo die Schemas jetzt stehen“; `search-catalog.test.ts`, „ohne Stufe führt der genannte Weg aus der Sackgasse“; beide Brüche in `docs/breaking-changes.md` · 4058a3ce77
- [x] Beschreibung und Recht je Operation sind über MCP und CLI dieselben.
  - Prüfung: critical · Paritätstest
  - Beleg: test · `fixed-tools.test.ts`, „Satz und Recht sind die aus catalog.list, das auch die CLI ausgibt“; `face-parity.test.ts` über Tor, CLI, HTTP-MCP und stdio-MCP · 4058a3ce77

## Comments

- 30.12.2026, Feedback: Aus 458 herausgelöst. Das Fünftel ist ein Vorschlag. Nicht in #372.
- 30.12.2026, Feedback: Geprüft auf Hinweis der Projektleitung: `catalog.describe` kann das gezielte Holen schon. Vorgesehen für 0.1.2; das Ticket zieht später nach `agent-experience`.
- 01.01.2027, Product Manager: Umgezogen aus `remote-control/460`, Inhalt unverändert. Zahlen in älteren Kommentaren meinen die alten Nummern.
- 01.01.2027, Product Manager: Zum Bau frei, keine Entscheidung offen.
- 2027-01-02: Gebaut mit agenten-zugriff/79 im Hauptprojekt #489 (Fork #45), `AGENT_API_VERSION` 1.26. Der volle CI-Lauf auf 4058a3ce77 ist grün (Linux, Lauf 53283794014). `fixed-tools.test.ts` ohne weitere Angabe meint `tests/unit/shared/agent-api/`.
- 2027-01-02, Grenze: Die 26 Suchen sind gewählt (je Bereich das Wort, dazu übliche Paare wie „create ticket“). Die Verläufe mit den wirklich häufigsten Suchen lagen nicht vor; ob es dort ebenso wirkt, zeigen erst echte Verläufe nach dem Merge. Im schlechtesten Fall („screenshot“, zwei Treffer) kommen Suche und Beschreibung auf 49 % der früheren Zeichen.
- 2027-01-02, nicht geprüft: Windows und macOS.
- 2027-01-02: Nach dem Session-Dienst (#30) trägt diese Änderung `AGENT_API_VERSION` 1.29 statt 1.26.
