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

- [ ] Eine Suche antwortet ohne Schemas, mit Kennung, einem Satz und dem nötigen Recht je Treffer, die besten zuerst.
  - Prüfung: critical · Vertragstest
- [ ] Das Schema einer Operation holt man mit dem vorhandenen `catalog.describe`; ein zweiter Weg entsteht nicht. Die Antwort der Suche nennt diesen Schritt. Das Ausgabeschema kommt dort nur noch auf Verlangen, wenn die Messung das rechtfertigt.
  - Prüfung: critical · Vertragstest
- [ ] Die mittlere Antwort auf die häufigsten Suchen hat höchstens ein Fünftel der heutigen Zeichen; Suche und Schema zusammen bleiben ebenfalls darunter, was heute anfällt.
  - Prüfung: critical · Messung vorher und nachher mit denselben Suchen
- [ ] Gibt es mehr Treffer, steht ihre Zahl da und wie man sie bekommt. Ohne Treffer nennt die Antwort nahe Begriffe.
  - Prüfung: standard · Unit-Test
- [ ] Was der Aufrufer nicht darf, bleibt so sichtbar oder verborgen wie heute.
  - Prüfung: critical · vorhandene Tests
- [ ] Agenten, die heute die Schemas in der Antwort erwarten, scheitern nicht still: Die Beschreibung des Werkzeugs und die Antwort sagen, wo sie jetzt stehen. Ein Aufruf mit falscher Eingabe nennt weiter das falsche Feld. Die Änderung steht in `docs/breaking-changes.md`.
  - Prüfung: critical · Vertragstest, Durchsicht
- [ ] Beschreibung und Recht je Operation sind über MCP und CLI dieselben.
  - Prüfung: critical · Paritätstest

## Comments

- 30.12.2026, Feedback: Aus 458 herausgelöst. Das Fünftel ist ein Vorschlag. Nicht in #372.
- 30.12.2026, Feedback: Geprüft auf Hinweis der Projektleitung: `catalog.describe` kann das gezielte Holen schon. Vorgesehen für 0.1.2; das Ticket zieht später nach `agent-experience`.
- 01.01.2027, Product Manager: Umgezogen aus `remote-control/460`, Inhalt unverändert. Zahlen in älteren Kommentaren meinen die alten Nummern.
- 01.01.2027, Product Manager: Zum Bau frei, keine Entscheidung offen. Paket in `.scratch/releases/specs/arbeitspakete.md`.
