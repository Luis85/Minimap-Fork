# 02: ADR: Minimap führt schreibende Git-Befehle aus

**What to build:** Ein neues ADR erlaubt die Git-Befehle für die Aktionen der Git-Leiste (I3–I15) mit Liste und Grund je Befehl; `PRODUCT.md` und die Verweise in ADR 0016 und 0017 werden angepasst.

**Type:** task

**Status:** needs-triage

## Abnahmekriterien

- [ ] `docs/adr/0022-…` nennt jeden schreibenden Befehl (vormerken, zurücknehmen, commit, amend, fetch, pull, push, `push -u`, `push --force-with-lease`, merge und rebase beim Pull samt `--abort`/`--continue`, switch, branch anlegen/`-d`/`-D`, verwerfen, stash) mit Grund.
- [ ] Das ADR nennt `git push origin --delete` für das Löschen auf dem Remote (I19) und entscheidet, ob `switch --track` beim Auschecken eines Remote-Branches erlaubt ist (Konfiguration, offen aus Runde 3).
- [ ] Das ADR nennt `push -u` als einzige Änderung an der Git-Konfiguration (I14) und schließt blankes `--force`, Fetch im Hintergrund und Aktionen in Worktrees aus (I5, I7, I12).
- [ ] Das ADR legt fest, dass Befehle mit möglicher Abfrage (fetch, pull, push) sichtbar in node-pty laufen (I6) und kein Geheimnis gespeichert wird.
- [ ] `PRODUCT.md` („Not in version 1“, „Built“) und die Folgen-Abschnitte von ADR 0016 und 0017 verweisen auf das neue ADR.

Entscheidungen in [`../spec.md`](../spec.md).

## Comments
