---
stage: verify
---

# 156: Ein neuer Arbeitsordner für dieses Projekt ist in wenigen Sekunden bereit

**What to build:** Beginnt eine Session in einem neuen Worktree von Minimap, nutzt er die vorhandenen Abhängigkeiten des Hauptordners, wenn sie passen. Nur wenn nicht, wird installiert.

**Type:** task

**Status:** ready-for-agent

Verwandt: 296 (Messung), 297 (lange Vorgänge), worktree-management/06

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Befund

**Gemessen** (Umsetzung, 296): Prüfen 0,1 s, Anlegen 2 bis 3 s, Vorbereiten 33 bis 39 s. Das Vorbereiten ist `npm ci`, der Befehl, den der Nutzer für dieses Projekt erlaubt hat. Dazu belegt ein eigenes `node_modules` rund 1,4 GB; derzeit liegen zehn davon unter `~/Minimap.worktrees/`.

`npm run worktree:add` verknüpft `node_modules` dagegen mit dem Hauptordner. Alle Worktrees unter `.claude/worktrees/` arbeiten schon so.

## Vorschlag

Ein kleines Skript im Projekt ersetzt den Befehl `npm ci`: Ist `package-lock.json` gleich der im Hauptordner und dort alles installiert, verknüpft es; sonst installiert es wie heute. Den erlaubten Befehl ändert der Nutzer am Rechner selbst.

## Abnahmekriterien

- [x] Bei gleicher `package-lock.json` ist ein neuer Worktree in höchstens 5 s vorbereitet, sonst läuft `npm ci` wie heute.
  - Prüfung: standard · Messung, dazu Test beider Wege
- [x] Entfernt Minimap einen solchen Worktree, bleibt `node_modules` im Hauptordner vollständig, auch bei erzwungenem Entfernen.
  - Prüfung: critical · Test mit einem Klon, nie am echten Hauptordner
- [x] `npm ci` oder `npm install` in einem verknüpften Worktree ändert oder leert den Hauptordner nicht; ein geänderter `package-lock.json` führt zu einer eigenen Installation.
  - Prüfung: critical · Test mit einem Klon
- [ ] Vorhandene Worktrees bleiben, wie sie sind.
  - Prüfung: standard · review

## Comments

- 27.12.2026, Projektleitung: Wartet auf die Antwort des Nutzers: eine gemeinsame Installation, wenn sie passt? Der Preis: Was ein Agent dort von Hand ändert, träfe alle verknüpften Worktrees; darum die beiden kritischen Kriterien.
- 27.12.2026, Entscheidung des Nutzers: Ja, gemeinsame Installation, wenn sie passt. Freigegeben, nach dem Paket aus 287, 284, 293 und 299.
- 27.12.2026, Umsetzung: Gebaut auf `halt/372-306` (`6e60cd9945`), noch nicht gepusht und nicht eingeschaltet: Minimap merkt sich je Projekt nur eine erlaubte Befehlsliste, Worktrees von `main` und von #372 brauchen aber verschiedene. Frage dazu in `umsetzung.md`. Gemessen 0,1 s. Verglichen wird mit dem installierten Stand des Hauptordners, nicht mit seiner Lockdatei. 21 Tests mit echtem git und npm an einem Klon.
- 27.12.2026, Entscheidung des Nutzers: Minimap merkt sich je Projekt mehrere erlaubte Befehle. Jeder wird einzeln am Rechner erlaubt, „Zustimmung entziehen“ nimmt alle.
- 27.12.2026, Umsetzung: Mehrere erlaubte Befehle gebaut und eingeschaltet (`halt/372-156`, noch nicht gepusht). `.minimap/worktree.json` nennt unter Linux und macOS `node scripts/install/prepare-worktree.mjs`, unter Windows weiter `npm ci`. Eine neue Zustimmung verdrängt die frühere nicht, „Zustimmung entziehen“ nimmt alle; gemerkt werden die letzten zehn. Q34 ist ergänzt. Probe an einem Klon mit echtem Worktree: 0,1 s, ein Test lief darin, das Entfernen ließ die Pakete des Hauptordners unverändert.
- 28.12.2026, Umsetzung: Läuft in der App (`4b74a6c71c`, CI-Lauf 52219549931 grün). Kriterien 1 bis 3 sind mit Messung und Tests am Klon belegt. Kriterium 4 bleibt für das Review offen: Das Skript arbeitet nur in dem Worktree, in dem es läuft. Damit es greift, muss der Nutzer den Befehl `node scripts/install/prepare-worktree.mjs` einmal am Rechner erlauben.
