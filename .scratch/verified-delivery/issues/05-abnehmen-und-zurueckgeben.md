# 05: Abnehmen und Zurückgeben

**What to build:** Im Abschnitt „Abnahme“ schließt „Abnehmen“ das Ticket, und „Zurückgeben …“ schreibt einen Grund mit den Prüfnotizen ins Ticket, schiebt es in die Bauspalte und bietet eine neue Session mit der Vorlage „Nacharbeit“ an.

**Type:** task

**Blocked by:** 04, aenderungen-pruefen/05

**Status:** needs-triage

## Abnahmekriterien

- [ ] „Abnehmen“ setzt `**Status:** resolved` und `resolved_from` wie das Schließen im Board; bei offenen Kriterien, fehlenden oder veralteten Belegen fragt Minimap einmal nach und nennt die Zahl („2 Kriterien ohne Beleg. Trotzdem abnehmen?“).
- [ ] „Zurückgeben …“ öffnet einen Dialog mit Pflichtfeld „Grund“ und den offenen Prüfnotizen des Tickets (an- und abwählbar); bestätigt schreibt Minimap einen datierten Eintrag unter `## Comments` (Grund, Prüfnotizen als `Datei:Zeile — Text`; erst hier gelangen Prüfnotizen ins Ticket, Q19), setzt `stage` auf die Bauspalte und behält den Status.
- [ ] Danach bietet der Dialog nur „Neue Session (Nacharbeit)“ an; Minimap tippt nie in das Terminal einer laufenden Session (Q16). „Session fortsetzen“ kommt später über die Zustellung der Agent Inbox.
- [ ] Die eingebaute Vorlage „Nacharbeit“ (Einstieg `ticket`, de und en) bittet, den letzten Rückgabe-Kommentar abzuarbeiten, die Belege zu erneuern und das Ticket wieder in die Prüfspalte zu schieben.
- [ ] Ohne Prüfspalte in der Konfiguration erscheinen beide Knöpfe nicht. Minimap schreibt dabei nur ins Ticket, nie in Git.
- [ ] Unit-Tests für das Schreiben ins Ticket (reine Funktion in `src/shared/workflow/`), Route und Dialog; ein E2E-Fall für Zurückgeben mit neuer Session gegen den Fake-`claude`.

## Comments
