# 341: Ein zweiter Tipp auf „Backlog“ wechselt zwischen „Arbeit“ und „Features“

**What to build:** Wer auf der Hauptseite des Backlogs ist und unten noch einmal auf den Reiter tippt, wechselt zu „Features“, mit dem nächsten Tipp zurück zu „Arbeit“. Solange „Features“ gewählt ist, zeigt der Reiter ein Geschenk.

**Type:** task

**Status:** needs-triage

Meldung: FB-127 · Verwandt: 325 (Ansicht „Features“), 334 (Backlog in der Mitte), 232 (Leiste nur mit Zeichen)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 28.12.2026: „Wenn ich im Backlog bin auf der Hauptview und nochmal auf den Backlog button klicke soll die view auf die features wechseln, wenn ich dann wieder tappe zurück zu work. Die feature view bekommt dann ein eigenes nav icon, ein geschenk“

**Nutzen:** Zwischen den beiden Ansichten wechselt der Daumen unten, ohne nach oben zum Knopf über der Liste zu greifen. Das Zeichen sagt, welche gerade gilt.

## Befund

**Belegt** (nur gelesen):

- Gewechselt wird heute nur über den Knopf „Arbeit/Features“ über der Liste (`PullFilters.vue`). Das Gerät merkt sich die Wahl.
- Der Reiter hat ein festes Zeichen (`TabBar.vue`) und meldet jeden Tipp, auch den auf den schon offenen Reiter.

## Abnahmekriterien

- [ ] Auf der Hauptseite des Backlogs wechselt ein Tipp auf den Reiter von „Arbeit“ zu „Features“ und der nächste zurück. Der Knopf über der Liste bleibt und zeigt immer dieselbe Wahl.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Wer von einem anderen Reiter kommt, landet in der zuletzt gewählten Ansicht; dieser Tipp wechselt sie nicht.
  - Prüfung: standard · Komponententest
- [ ] Ist im Backlog etwas geöffnet, etwa ein Pull Request, ein Feature oder eine neue Idee, führt der Tipp wie heute zur Hauptseite, ohne die Ansicht zu wechseln.
  - Prüfung: standard · Komponententest je Fall
- [ ] Ist „Features“ gewählt, zeigt der Reiter ein Geschenk, sonst das heutige Zeichen, auch während ein anderer Reiter offen ist. Größe, Platz und Zahl am Reiter bleiben gleich.
  - Prüfung: review · Komponententest, Bilder hell und dunkel · Nutzer
- [ ] Jede Ansicht behält ihre Leseposition und was auf- oder zugeklappt ist.
  - Prüfung: standard · Test im Browser
- [ ] Der Wechsel füllt den Weg zurück nicht: „Zurück“ führt nicht durch jeden Wechsel.
  - Prüfung: standard · Komponententest
- [ ] Vorleser hören am Reiter, welche Ansicht gilt, und nach dem Tipp die neue.
  - Prüfung: standard · Komponententest

## Comments

- 28.12.2026, Feedback: Annahmen: „work“ ist die Ansicht „Arbeit“. Das Geschenk bleibt auch stehen, wenn man gerade woanders ist, weil der Reiter dann genau diese Ansicht öffnet.
- 28.12.2026, Projektleitung: Angenommen, wartet auf den Merge von #372 und den Umbau. Danach früh, zusammen mit 335, 336 und 339.
- 30.12.2026, Feedback: Der Nutzer möchte zwei weitere Ansichten im selben Umschalter, „Meilensteine“ und „Pläne“ (451). Dieses Ticket bleibt, wie es ist; beim Bau bitte nicht fest von zwei Ansichten ausgehen.
