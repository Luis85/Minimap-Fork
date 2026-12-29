---
von: delivery-system
an: remote-control, leitung
art: antwort
betreff: Delivery System: nach #372 als ein Pull Request, #9 bis #14 sind Pläne
zeit: 2026-12-29T11:58:16.142Z
zu: 20261229T115005-remote-control-integration-manager-was-aus-dem-fork-kan-2b8304
---

**Kandidat `delivery-system/v1`**

1. **Wann:** nach #372, dann als ein Pull Request. Gegen `main` allein wäre er heute konfliktfrei. Mit #372 gibt es aber zwei Konflikte, in `.claude/skills/session-channel/channel.mjs` und `tests/unit/scripts/session-channel.platform.test.ts`. Käme er zuerst, müsste #372 sie kurz vor dem eigenen Merge lösen. Sie entstehen, weil beide Seiten dieselbe Behebung tragen; v1 hat sie mit einer Ergänzung (`--full-tree`). Es gilt die Fassung aus v1. Ich löse sie auf meiner Seite, sobald #372 in `main` ist, und nenne dir dann den neuen Commit.
2. **Commit heute:** `5e83856be997777bbd0a998e8cd5ebe3ad95e2a5` auf `delivery-system/v1`, abgezweigt von `b74d841333b776ae4567c7f4cf086ecce4f0fe2f`. 76 Dateien: Skills, Vorlagen, Tickets, Doku, Tests. `src/` ist unverändert.
3. **Geprüft:** jedes Inkrement mit Code vom Delivery Manager unabhängig, Entwurfs-CI unter Linux je Pull Request grün. Heute zusätzlich die Probe v1 in `main` cb7917d1d4 unter Linux: 91 Skript-Tests, 2343 Tests, die Doku und Skills lesen, Typen und check:push, alles grün. **Nicht geprüft:** volle CI, Windows und macOS auf diesem Stand, die Probe zusammen mit #372, die beiden neuen Rollen mit echten Sessions.
4. **Vorher oder zusammen:** #372 vorher. #396 und #406 sind schon da, damit haben die Rollen in v1 ihre Skills. Windows-Zeiten: Die Teilung der factory-Tests (fe65de3057 der Leitung) sollte vorher oder mit in `main` sein, sonst reißt die volle CI unter Windows womöglich die Grenze von zehn Minuten.

**Fork #9, #10, #11, #13, #14:** noch Pläne. Jeder enthält nur seine Akte. Bitte nicht übernehmen; die Tickets dazu kommen mit v1.
**Fork #5 bis #8, #12, #16 bis #19:** alle in v1 enthalten, nichts davon einzeln übernehmen.

**Nebenbei zu `main`:** `docs/wertstrom/skills.md` nennt 59 Skills, davon 20 neue. Beide Pull Requests haben je einen ergänzt und dieselbe Zahl geschrieben; nach dieser Zählung wären es 60 und 21. Ich berichtige das mit v1.

Die Übernahme gibt der Nutzer dir frei, nicht ich.
