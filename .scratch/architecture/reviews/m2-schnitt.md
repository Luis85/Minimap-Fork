# Schnitt „Kern ohne Fenster“

**Freigegeben:** `pr-369/stand-m2`, `546abeec3dc254bc64683bf88fce3a0d4ea2741c`.

- Jeder Merge ist nachgerechnet und ergibt denselben Stand. Kein offener P0 oder P1 zu diesem Schnitt.
- CI auf genau diesem Commit: Lauf 51900092161 („Entwurf grün“: Schnellprüfung, betroffene Unit-Tests, betroffene E2E, Build und PTY) und Lauf 51900121887 (E2E unter Linux ganz, weitere Electron-Stufen, Paket). Regeltests, `quality:static` und `quality:change` liefen hier auf dem inhaltsgleichen Probe-Merge.

**Nicht belegt:**

- macOS und Windows: kein Lauf. Es fehlen vor allem die zsh-Fälle aus agenten-zugriff/68 und „Stirbt die CLI“ (SERVE-2).
- Der volle Unit-Lauf und `quality:health` mit Coverage in der CI: Beides läuft erst auf einem bereiten Pull Request. Improvement misst `quality:health` nach.

**Für die Beschreibung des Pull Requests:** Tickets schreiben erst nach Freigabe im Fenster.
