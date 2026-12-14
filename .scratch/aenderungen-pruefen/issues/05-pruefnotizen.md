# 05: Prüfnotizen an Zeilen

**What to build:** In der Diff-Ansicht schreibt der Nutzer an eine Zeile oder einen Bereich eine Prüfnotiz; Notizen bleiben lokal, bis „Zurückgeben …“ sie ins Ticket schreibt, und stehen auf „veraltet“, wenn sich die Zeile ändert.

**Type:** task

**Blocked by:** 03, 04

**Status:** needs-triage

## Abnahmekriterien

- [ ] Eine Notiz entsteht über einen Knopf am Zeilenrand oder eine Auswahl von Zeilen und eine Tastenkombination; sie trägt Datei, Zeilen, Seite (alt oder neu), Text und den Inhalt der Zeilen, an denen sie hängt.
- [ ] Notizen liegen je Ordner und Ticket im Benutzerdatenordner, gelesen mit Valibot; ungültige fallen weg, ohne die anderen zu verlieren.
- [ ] Ändert sich der Inhalt der Zeilen, steht die Notiz als „veraltet“ da (Wort), bleibt aber lesbar und sendbar.
- [ ] Die Liste der Notizen eines Tickets steht im Abschnitt „Abnahme“ und im Dialog „Zurückgeben …“ (`verified-delivery/05`); nach dem Zurückgeben sind die geschriebenen Notizen erledigt und verschwinden aus der Liste.
- [ ] Notizen gehen nie von selbst ins Repo oder an eine Session; erst „Zurückgeben …“ schreibt sie ins Ticket (Q19).
- [ ] Unit-Tests für Ablage, Veralten (reine Funktion) und Komponente.

## Comments
