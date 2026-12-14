---
stage: verify
---
# 203: „Suche im Fokus beim Anhängen“ scheitert unter Last

**What to build:** Der E2E-Fall `05b-raster-anhaengen-und-last` › „lässt die Suche im Fokus, wenn das Terminal dahinter fertig anhängt (Feinschliff 25, suche/07)“ hält unter Last nicht: Im parallelen Lauf hing das Terminal in zwei von drei Läufen nicht innerhalb von 20 s an. Einzeln und seriell besteht er.

**Type:** bug

**Status:** ready-for-agent

## Kontext

Messung: [e2e-messung.md](../research/e2e-messung.md). `tests/e2e/parallel.mjs` wiederholt ihn derzeit einzeln und meldet ihn als „unter Last gescheitert“. Klären, ob die App unter Last zu langsam anhängt (dann ein Befund der App) oder ob der Fall auf etwas wartet, das unter Last später kommt.

## Abnahmekriterien

- [x] Ursache geklärt: App oder Fall.
- [ ] Drei parallele Läufe ohne Wiederholen dieses Falls.

## Comments

**2026-12-14 (Orchestrator):** Ursache gefunden, sie liegt in der App, nicht im Fall.

- Eine Probe im Fall (Text der Schrittliste beim Scheitern) zeigte in drei parallelen Läufen jedes Mal dasselbe: „Terminal konnte nicht verbunden werden … Öffnen nicht möglich: Die Terminalverbindung ließ sich nicht vollständig trennen. Erneut versuchen“, nach 1,6 s. Das Anhängen scheitert also mit `detachIncomplete` (`src/main/terminal/terminals.ts`, `attachAdmission` in `attach-attempt.ts`); der Fall wartet danach 20 s auf ein Bild, das nicht mehr kommt. Langsam ist nichts, und das Fenster ist sichtbar (`visibilityState` visible, Fokus da), Verdeckung scheidet aus.
- Auslöser ist der Fall davor („weniger Bewegung“, Feinschliff 21) mit denselben drei Sessions (`zoegert0…2`): Im parallelen Lauf dauert er jedes Mal 20,0 s statt 4 s, er endet also erst, als die Warteschlange nach `SETTLE_GIVE_UP_MS` aufgibt. Seine Anhänge sind dann noch am Enden, und das neue Anhängen derselben Session wird zu Recht abgewiesen (nie zwei Prozesse in einer Session).
- Allein, auch viermal zugleich, und mit Teil 1 viermal zugleich bestand der Fall 8 von 8 Mal; die Last der anderen Teile braucht es.
- Für Nutzer ist das ein echtes Rennen: Eine Session schnell wieder öffnen, während ihr altes `claude attach` noch endet, zeigt „Öffnen nicht möglich“ statt kurz zu warten. Vorschlag: beim Anhängen auf das Ende des alten Anhängens warten (begrenzt, wie `closeTerminal` mit `terminalsEnded`), mit Unit-Test; die Abweisung selbst bleibt. Das ist eine Änderung im Terminal-Kern und gehört in ein eigenes Ticket.
- Zweites Kriterium offen: `parallel.mjs` wiederholt den Fall weiter einzeln, bis die App wartet.

