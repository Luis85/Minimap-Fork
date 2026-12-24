# 141: Fünf Einstellungen ohne entschiedene Geltung oder Schreibregel

**What to build:** Fünf Zeilen führt E131 als Einstellung, ohne dass Geltung, Merkmal oder Schreibregel entschieden sind: Archivfrist und Hinweise der Inbox, die Laufgrenzen der Inbox, die gewählte Regel des Studios und Konto und Anbieterziel eines Ordners. Sie werden Definitionen, sobald der Nutzer je Zeile entschieden hat.

**Type:** task

**Blocked by:** 120, 119

**Status:** needs-info — offen sind Geltung und Merkmal von drei Zeilen und die Schreibregel für Konto und Anbieterziel eines Ordners

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 7 · Entscheidungen 119, 131, 132, 135

**Anforderungen:** A14, A23, A28

Zeilen der Einordnung (5 von 67): `inbox-view.json · archiveDays, notices`, `agent-inbox/<SHA-256>.jsonl · Grenzen`, `studio-rules.json`, `provider-settings.json · account:<Ordner>`, `provider-settings.json · folder:<Ordner>`. Tabelle: [Einordnung der Profildateien](../../architecture/research/einordnung/d-profildateien.md). Offene Fragen: (1) `archiveDays` und `notices` der Inbox: `app` oder `folder`? Empfehlung der Einordnung (1f): `app`. (2) Tragen die Laufgrenzen der Inbox Rechte? Empfehlung (6): ja, Geltung `folder` mit „lokal“, heraus aus dem Journal. (3) Teilt das Team die gewählte Regel in `studio-rules.json`? Empfehlung (13): Geltung `folder` im Projekt; die Einordnung hat den Zweck der Regel nicht gelesen. (4) Konto und Anbieterziel eines Ordners nennt E135 persönlich und lokal, nach E119 ändert Konten und Vorgaben nur der Mensch; ein lokaler Wert ohne Merkmal ginge sonst mit `control`. Empfehlung: Beide tragen das Merkmal (1b der Einordnung), dann schreibt nur der Besitzer.

## Abnahmekriterien

- [ ] Jede der fünf Zeilen hat eine Definition mit der entschiedenen Geltung und, wo entschieden, dem Merkmal „trägt Rechte“ mit strengstem Wert.
  - Prüfung: critical · Test gegen die Entscheidung im Plan; Regeltest aus 119 · manual
- [ ] Wer einen dieser Werte schreiben darf, folgt der Entscheidung und ist je Art von Aufrufer geprüft.
  - Prüfung: critical · Test je Zeile und je Art von Aufrufer · manual
- [ ] Der Umzug ist ein Schritt des Mechanismus aus 120, mit Sicherung der alten Datei; kein Wert geht verloren, und ein zweiter Lauf ändert nichts (A28).
  - Prüfung: critical · Test mit einem Profil alter Form unter `fixtures/`: Werte vor und nach dem Umzug gleich, zweiter Lauf ohne Änderung · manual

## Comments
