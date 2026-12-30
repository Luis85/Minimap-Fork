# 451: Der Umschalter im Backlog kennt auch Meilensteine, Umsetzungspläne und Releases

**What to build:** Der Umschalter „Arbeit/Features“ im Backlog am Handy bekommt drei weitere Ansichten: „Meilensteine“, „Pläne“ und „Releases“.

**Type:** task

**Blocked by:** 341

**Status:** needs-triage

Meldung: FB-159, FB-160, FB-163 · Verwandt: 456 (Releases), 452 (Meilensteine), 453 (Umsetzungspläne), 325 (Ansicht „Features“), 341 (Reiter wechselt die Ansicht), 317 (gemeinsame Liste)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 30.12.2026: „Ich möchte im Backlog auch Milestones anlegen/verwalten/managen/verknüpfen können. Zusätzlich möchte ich im Backlog auch Umsetzungspläne erstellen/verwalten/managen/verknüpfen können. Das sind alles views die über den Work/Feature switch umgeschaltet werden können“

Der Nutzer später am 30.12.2026: „Milestones sind etwas eigenes. Releases müssen dann auch eine Backlog View werden“

**Nutzen:** Was gerade läuft, woran es hängt, bis wann es fertig sein soll und in welcher Reihenfolge es entsteht, steht an einem Ort.

## Befund

**Belegt** (nur gelesen):

- Der Umschalter kennt genau zwei Werte: `features` oder keinen (`pull-list.ts`, `PullFilters.vue`).
- 341 lässt einen zweiten Tipp auf den Reiter zwischen „Arbeit“ und „Features“ wechseln und zeigt dort ein Geschenk. Mit fünf Ansichten braucht das eine neue Regel.
- Alle Listen des Backlogs nutzen eine gemeinsame Baumliste (317).

## Abnahmekriterien

- [ ] Vor dem Bau gibt es einen Clickdummy für 451 bis 456 zusammen, den der Nutzer bestätigt. Er zeigt mindestens zwei Lösungen für fünf Ansichten bei 320 Pixel, etwa einen Umschalter für die häufigen und eine Auswahlliste für alle.
  - Prüfung: review · Clickdummy · Nutzer
- [ ] Der Umschalter bietet „Arbeit“, „Features“, „Meilensteine“, „Pläne“ und „Releases“ und passt bei 320 Pixel, ohne dass Wörter abgeschnitten sind.
  - Prüfung: review · Komponententest, Bilder bei 320 und 390 Pixel · Nutzer
- [ ] Ein weiterer Tipp auf den Reiter wechselt die Ansicht; jede hat dort ihr eigenes Zeichen. Der Clickdummy zeigt die Wege zur Wahl: die Auswahl öffnen (Vorschlag der Projektleitung), zwischen den beiden zuletzt benutzten wechseln oder der Reihe nach durch alle.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Jede Ansicht behält Leseposition, Filter und Auf- und Zugeklapptes. Das Gerät merkt sich die Wahl.
  - Prüfung: standard · Komponententest
- [ ] Eine Ansicht ohne Einträge sagt, wofür sie da ist, und bietet das Anlegen an.
  - Prüfung: standard · Komponententest
- [ ] Vorleser hören, welche Ansicht gilt.
  - Prüfung: standard · Komponententest

## Comments

- 30.12.2026, Feedback: Angelegt. Annahme: Gemeint ist das Backlog am Handy; die Daten sind dieselben wie am Rechner.
- 30.12.2026, Feedback: Laut Projektleitung darf der gemeinsame Clickdummy in 0.1.2 entstehen, gebaut wird danach. Vorher kommt der Schnitt des Backlogs nach Epics (`backlog/epics-auf-main`); 452 und 453 setzen auf dieser Ordnung auf.
- 30.12.2026, Feedback: Um „Releases“ erweitert (FB-163, 456). Der Dateiname nennt noch vier Ansichten, damit Verweise gültig bleiben.
- 30.12.2026, Feedback: Vorgaben der Projektleitung für den Clickdummy ergänzt.
