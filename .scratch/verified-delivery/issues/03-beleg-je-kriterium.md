# 03: Beleg je Abnahmekriterium im Ticket

**What to build:** Die umsetzende Session schreibt unter jedes abgehakte Kriterium einen Beleg (Art, Text, Commit); Minimap liest ihn mit dem Ticket, und die Vorlage „Umsetzen“ verlangt ihn.

**Type:** task

**Blocked by:** 02

**Status:** needs-triage

## Abnahmekriterien

- [ ] Das Format steht in `docs/agents/issue-tracker.md` unter „File formats“ und in der Vorlage der Einrichtung (`src/shared/setup/content/<sprache>/issue-tracker.md`): eingerückte Zeile `  - Beleg: <art> · <text> · <commit>` unter dem Kriterium; Arten `test`, `befehl`, `screenshot`, `commit`, `manuell`; der Commit ist Pflicht außer bei `manuell`; mehrere Belege je Kriterium, je eine Zeile (Q9). Lange Logs gehören nicht ins Ticket, der Beleg nennt Befehl und Ergebnis (Q3).
- [ ] Der Leser in `src/shared/workflow/` liefert je Kriterium seine Belege (null bis mehrere); ungültige Zeilen gelten als „kein Beleg“, nie als Fehler. Abhaken, Hinzufügen und Entfernen eines Kriteriums im Board behalten seinen Beleg bzw. entfernen ihn mit.
- [ ] Ein Screenshot-Beleg verweist auf `issues/assets/` nach den bestehenden Regeln für Bilder.
- [ ] Die eingebaute Vorlage „Umsetzen“ (de und en) bittet die Session, je abgehaktem Kriterium einen Beleg mit dem Commit zu schreiben, auf dem er entstand.
- [ ] Je Beleg bleibt die Herkunft nachvollziehbar. Ein vom umsetzenden Agenten gemeldeter Test bleibt als solcher erkennbar, auch wenn Minimap den Bericht einliest (Q13, Q35).
- [ ] Unit-Tests für Leser und Schreiber mit Aufzeichnungen unter `fixtures/workflow/`; bestehende Tickets ohne Beleg lesen sich unverändert.
- [ ] Beim Grilling und Anlegen des Tickets schlägt der Agent pro Kriterium eine Prüfung mit erwartetem Ergebnis vor. Der Plan bleibt vom späteren Ergebnis unterscheidbar (Q34).
- [ ] Bei der Planung schlägt die Session passend zum Risiko Prüfungen vor. Der Nutzer kann den Umfang ändern. Kritische Funktionen können eine unabhängige Review und menschliche Bestätigung erfordern (Q40).

## Comments
