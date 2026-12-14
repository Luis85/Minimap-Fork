# 03: Beleg je Abnahmekriterium im Ticket

**What to build:** Die umsetzende Session schreibt unter jedes abgehakte Kriterium einen Beleg (Art, Text, Commit); Minimap liest ihn mit dem Ticket, und die Vorlage „Umsetzen“ verlangt ihn.

**Type:** task

**Blocked by:** 01

**Status:** needs-triage

## Abnahmekriterien

- [ ] Das Format steht in `docs/agents/issue-tracker.md` unter „File formats“ (Vorschlag: eingerückte Zeile `  - Beleg: <art> · <text> · <commit>` unter dem Kriterium; Arten `test`, `befehl`, `screenshot`, `commit`, `manuell`) und in der Vorlage der Einrichtung (`src/shared/setup/content/<sprache>/issue-tracker.md`).
- [ ] Der Leser in `src/shared/workflow/` liefert je Kriterium den Beleg oder keinen; ungültige Zeilen gelten als „kein Beleg“, nie als Fehler. Abhaken, Hinzufügen und Entfernen eines Kriteriums im Board behalten seinen Beleg bzw. entfernen ihn mit.
- [ ] Ein Screenshot-Beleg verweist auf `issues/assets/` nach den bestehenden Regeln für Bilder.
- [ ] Die eingebaute Vorlage „Umsetzen“ (de und en) bittet die Session, je abgehaktem Kriterium einen Beleg mit dem Commit zu schreiben, auf dem er entstand.
- [ ] Unit-Tests für Leser und Schreiber mit Aufzeichnungen unter `fixtures/workflow/`; bestehende Tickets ohne Beleg lesen sich unverändert.

## Comments
