# 09: Ein vorhandenes Profil zieht vollständig um

**What to build:** Belegt ist, dass die Release-Fassung ein älteres Profil übernimmt, ohne dass Sessions, Entwürfe, Einstellungen oder Rechte verloren gehen. Geprüft wird nur an einer Kopie.

**Type:** task

**Status:** needs-triage

Bezug: `docs/breaking-changes.md` („Formate auf der Platte“), sessions/68 und 102 (Register der Sessions), app-rahmen/120 und 133 (Umzug der Einstellungen).

## Abnahmekriterien

- [ ] Ein Profil aus Beta 9 und eines aus dem Stand vor dem Umbau liegen als Kopie vor. Kein Schritt schreibt in das echte Profil; der Ablauf nennt, wie man das sicherstellt.
- [ ] Vorher und nachher gezählt und verglichen: Sessions, Chats, Entwürfe, Konten, Einstellungen, Rechte je Ordner, Whiteboards, Workflows und Läufe. Jede Abweichung ist erklärt oder ein Befund.
- [ ] Ein zweiter Start mit demselben Profil ändert nichts mehr daran.
- [ ] Ein während des Umzugs beendeter Prozess verliert nichts; der nächste Start führt ihn zu Ende.
- [ ] Was sich ohne echtes Profil prüfen lässt, steht als Test mit Beispieldaten in der CI, unter Windows und Linux.
- [ ] Der Nutzer hat den Vergleich an einer Kopie seines eigenen Profils gesehen. Inhalte daraus stehen in keinem Ticket und keinem Protokoll.

## Comments

- 2026-12-28, angelegt vom Delivery Manager für Phase 4 des ersten Release.
- 2026-12-29, Delivery Manager: Probe an erfundenen Profilen aus Beta 9 und `90a470280c` auf dem Probestand `2744353550` (#372 mit dem Release-Stand), Test und Beispiele auf `arbeit/leitung-umzugsprobe`. Kein Verlust, zweiter Start ohne Änderung, Abbruch nach jedem Schreiben aufgeholt. Offen: Lauf unter Windows, Chats einzeln gespeichert (remote-control/375, 382), Geltung gekoppelter Geräte und Tokens, Vergleich an einer Kopie des Nutzerprofils.
