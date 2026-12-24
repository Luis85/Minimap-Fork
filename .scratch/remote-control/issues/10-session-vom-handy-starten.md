---
stage: build
---

# 10: Native Session vom Handy starten

**What to build:** Mit dem Recht „Sessions starten“ beginnt das Handy eine native Session in einem offenen Projekt, bedient sie und unterbricht sie.

**Type:** task

**Blocked by:** 03

**Status:** ready-for-agent

Plan: [Ausbau](../specs/ausbau.md) · Entscheidungen 3, 4

**Anforderungen:** A3

## Hinweise zum Bau

- Entwurf: `prototype/ausbau/NeueSession.vue`.
- Geräte liegen als `strictObject` in `identity.ts`: Feld optional mit Vorgabe `false`, sonst fällt die ganze Liste weg. `provisionChatWorktree` verlangt heute ein Fenster. Start über `startNative`, Unterbrechen über `item.interrupt`.

## Abnahmekriterien

- [ ] „Sessions starten“ ist ein eigenes Recht je Gerät, anfangs aus, vergeben am Rechner; vorhandene Kopplungen bleiben erhalten und haben es nicht.
  - Prüfung: critical · Test mit gespeicherten Geräten im heutigen Format · manual
- [ ] Ohne das Recht lehnt der Rechner den Start ab, auch bei direktem Aufruf.
  - Prüfung: critical · Test der Route · manual
- [ ] Zur Wahl stehen nur „Nur lesen“ und „Mit Freigabe“; anderes lehnt der Rechner ab.
  - Prüfung: critical · Test der Route · manual
- [ ] Anbieter, Modell, Aufwand und Ordner (Hauptordner oder neuer Worktree) kommen vom Rechner; ein nicht angemeldeter Anbieter ist als solcher benannt.
  - Prüfung: standard · Test und Bild bei 390 px · studio
- [ ] Die neue Session erscheint am Rechner ohne Neuladen, und ein laufender Lauf lässt sich vom Handy unterbrechen.
  - Prüfung: standard · Test und Lauf in der App · manual
- [ ] Brauchen Einrichtungsbefehle eines Worktrees eine Zustimmung, sagt das Handy das und erteilt sie nicht.
  - Prüfung: critical · Test · manual

## Comments

- Gebaut in Welle 2 (5e88d1643, 8dbd35e5e, 12177c54b, d7f8468f9, c685b33f9, 63b011e82), Prüfung am Ende. Von Hand offen: ein Start vom Handy in der echten App.
