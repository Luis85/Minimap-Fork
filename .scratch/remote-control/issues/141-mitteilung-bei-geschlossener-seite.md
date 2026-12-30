# 141: Mitteilungen kommen auch bei geschlossener Handyseite an

**What to build:** Meldungen aus 140 und Rückfragen erreichen das Handy, auch wenn die Handyseite geschlossen ist.

**Type:** task

**Blocked by:** 140

**Status:** needs-triage

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

**Anforderungen:** A6

## Entschieden

Der Nutzer erlaubt den Push-Dienst des Browserherstellers (beim iPhone Apple), wenn es technisch geht (26.12.2026). Der Dienst sieht, dass und wann eine Mitteilung kommt, nicht den Inhalt. Der Ausschluss in `specs/ausbau.md` gilt damit nicht mehr und wird beim Bau angepasst.

## Offen: geht es auf dem iPhone des Nutzers?

Push braucht die installierte Seite und einen Service Worker, und den gibt es nur mit vertrautem Zertifikat. Minimap stellt sich sein Zertifikat selbst aus, ohne `extendedKeyUsage`. Zuerst klären, ob sich **Benachrichtigen** beim Nutzer einschalten lässt. Wenn nicht, braucht es vorher einen Weg zu einem vertrauten Zertifikat als eigenes Ticket.

## Vorgaben

- Anfangs aus, je Gerät einschaltbar, mit einem Satz dazu, über wen die Mitteilung läuft.
- Push-Dienste verlangen eine Kontaktangabe des Absenders. Dort steht nie eine Adresse des Nutzers, sondern eine allgemeine des Projekts.
- Vor dem Bau eine Probe: eine Mitteilung vom Rechner an das iPhone des Nutzers bei geschlossener Seite.

## Abnahmekriterien

- [ ] Ohne Einschalten geht keine Anfrage an einen Push-Dienst.
  - Prüfung: critical · Unit-Test
- [ ] Die Mitteilung enthält nur die Art, keine Inhalte und keine Namen.
  - Prüfung: critical · Unit-Test
- [ ] Entkoppeln oder Ausschalten beendet die Mitteilungen für dieses Gerät.
  - Prüfung: critical · Unit-Test
- [ ] Am iPhone des Nutzers bei geschlossener Seite angekommen.
  - Prüfung: review · am Gerät · Nutzer

## Comments

- 26.12.2026, Projektleitung: Der Nutzer will Mitteilungen auch bei geschlossener Seite. Der Push-Dienst ist erlaubt, wenn es technisch geht; offen ist das Zertifikat.
- 26.12.2026, Projektleitung: Vom Nutzer zurückgestellt; 138, 142 und 139 gehen vor.
