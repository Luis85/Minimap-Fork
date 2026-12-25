# 13: Entwurf zu G5: Ziel je Art von Beitrag und die Importe ohne Stufe

**What to build:** Der Entwurf nennt für jede der 25 Arten von Beiträgen das Ziel (Ansicht, Beitrag einer Region oder Fähigkeit), beschreibt Ansichtsregister und Ansichts-Vertrag als Schnittstelle und beantwortet die Importe des Rahmens, für die der Plan keine Stufe hat.

**Type:** task

**Blocked by:** 12

**Status:** ready-for-human

Plan: [App-Rahmen als reine Hülle](../specs/app-rahmen-als-huelle.md) · Vorarbeit · Entscheidungen 20, 36, 40, 58, 59, 60, 65, 66

**Anforderungen:** A2, A7

Skills: `technical-discovery`, danach `target-architecture` in Ticket 14. Grundlage: [Nachzählung](../research/nachzaehlung-rahmen-plan.md), [Zuordnung](../research/zuordnung-stores-composables.md), Befund aus Ticket 12.

## Abnahmekriterien

- [ ] Eine Tabelle im Plan (Abschnitt „Entwurf“) nennt für jede der 25 Arten von Beiträgen aus `src/renderer/src/plugins/define.ts` und `src/shared/plugins/define.ts` das Ziel: Ansicht, Beitrag einer Region oder Fähigkeit, mit dem Bereich, der sie liest.
  - Prüfung: review · Jede Art genau einmal, keine ohne Ziel · manual
- [ ] Der Ansichts-Vertrag steht als TypeScript-Skizze im Plan: Daten einer Ansicht (Typ-ID, Lader, Schema der Angaben, ersetzbar, Lebensdauer, alter Name) und was die Ansicht vom Rahmen bekommt und ihm meldet (Fokus, Esc, Verlauf, Name im Tab, Ansage, Rückfrage, „braucht dich“).
  - Prüfung: review · Skizze deckt A3, A5, A8, A15, A16, A18 · manual
- [ ] Für jeden Import, den die Nachzählung unter „keine Stufe“ und „Stufe unklar“ führt, steht der Weg fest: welches Ticket ihn löst oder welche Art von Beitrag er braucht. Die Tickets 62, 64, 65 und 66 sind danach nachgeführt und verlassen `needs-info`, oder der Kommentar sagt, was fehlt.
  - Prüfung: review · Liste Import → Ticket, 48 Zeilen · manual
- [ ] Offene Fragen zu G5 aus dem Plan sind beantwortet oder dem Nutzer als Frage gestellt: das Whiteboard als Überlagerung, Einrichtung und Start, die Bausteine der Suche und die Diff-Komponenten in `ui/`. Titel und Statuswort (Entscheidung 65) und der Behälter für den Stapel des Fensters (Entscheidung 66) stehen in der Skizze.
  - Prüfung: review · Abschnitt „Offene Fragen“ des Plans nachgeführt · manual

## Comments

- 2026-12-24, geschnitten mit `slice-tickets` aus dem Plan „App-Rahmen als reine Hülle“.
- 2026-12-24, Person: Der Entwurf braucht Urteile des Nutzers und läuft in einer Sitzung mit ihm (Entscheidung 70).
- 2026-12-25, seit #79 gehört auch `boardEditor` in die Tabelle (Befund in Ticket 62), dazu `search`, `add.popup` und `overviewLink` eines Ribbon-Bereichs (Ticket 28).
