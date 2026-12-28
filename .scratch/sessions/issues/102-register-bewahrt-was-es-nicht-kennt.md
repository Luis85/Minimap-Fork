---
stage: refine
---

# 102: Das Register bewahrt Einträge und Felder, die es nicht kennt

**What to build:** Steht im Register einer Session etwas, das diese Fassung von Minimap nicht kennt, bleibt es beim Speichern erhalten. Wer von einer neueren Fassung zurückgeht, verliert keine Session.

**Type:** bug

**Blocked by:** keine

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5 · Entscheidungen 365 bis 376

**Anforderungen:** A24

Der Eintrag ist ein `v.strictObject` (`src/shared/sessions/session-record.ts`). Ein unbekanntes Feld oder Wort macht die ganze Zeile ungültig: `readSessionRecords` lässt sie weg, und `grouped` in `src/main/sessions/session-register.ts` schreibt den Ordner ohne sie zurück, auch bei jeder fremden Änderung. Der kommende Session-Kern (E365 bis E376) bringt neue Felder und Wörter. Der Schutz wirkt nur, wenn ihn schon die erste ausgelieferte Fassung hat; darum kommt dieses Ticket **vor** #369 in `main`.

## Abnahmekriterien

- [ ] Eine Zeile mit unbekanntem Feld bleibt nutzbar, wenn alles Bekannte stimmt; das Feld steht nach dem Speichern unverändert da, auch in `backend`, `place` und `origin`.
  - Prüfung: critical · Test je Ebene, mit eigener Änderung an derselben Zeile · manual
- [ ] Eine Zeile, die nicht lesbar ist (unbekanntes Wort, kaputter Wert), steht nach jedem Speichern unverändert da, auch nach dem Aufräumen alter Einträge.
  - Prüfung: critical · Test mit Änderungen an anderen Zeilen desselben Ordners und an anderen Ordnern · manual
- [ ] Zu einer nicht lesbaren Zeile entsteht kein zweiter Schreiber: Solange ihre Kennungen lesbar sind, gilt die Session als unklar und wird nicht neu vergeben.
  - Prüfung: critical · Test, der diese Session starten oder fortsetzen will · manual
- [ ] Entfernt der Nutzer einen Ordner oder löscht eine Session, gehen auch ihre unlesbaren Zeilen mit; unbegrenzt wächst die Datei nicht.
  - Prüfung: standard · Test · manual
- [ ] `turnOwners` und die alten Tabellen unter `links` in derselben Datei verhalten sich ebenso.
  - Prüfung: standard · Test · manual

## Comments

- 2026-12-28: Angelegt nach dem Schnitt des Architekten, von der Leitung am Code bestätigt (`grouped`, `readSessionRecords`).
