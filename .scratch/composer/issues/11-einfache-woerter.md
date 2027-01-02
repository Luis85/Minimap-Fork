# 11: Einfache Wörter statt Fachwörter

**What to build:** Wer kein Technikwissen hat, versteht die Wörter rund um den Composer. Sie heißen überall gleich: am Rechner, am Handy und im Glossar.

**Type:** task

**Blocked by:** None

**Status:** needs-triage

Plan: [Ein Composer, ein Verlauf](../specs/ein-composer.md)

Entschieden hat der Nutzer am 2. Januar 2027: einfachere Namen, und dann überall. Entschieden sind „Platz schaffen“, „Lieferung“ und dass „Skill“ bleibt. „Arbeitsstand“ ist ein Vorschlag des UX Designers:

| Heute | Neu | Stellen im deutschen Katalog |
| --- | --- | --- |
| Verdichten, Verdichtung | Platz schaffen, Platz geschaffen | 14 Zeilen in 6 Dateien |
| Skill, Skills | bleibt „Skill“ (Nutzer, 2. Januar 2027) | 31 Zeilen in 15 Dateien |
| Pull Request, PR | Lieferung (entschieden am 2. Januar 2027) | 112 Zeilen in 32 Dateien |
| Arbeitsstand | bleibt (Vorschlag) | 55 Zeilen in 23 Dateien |

Ein Pull Request heißt nur noch dort so, wo es um GitHub selbst geht. „Lieferung“ steht im Glossar schon für die Übergabe aus einem Fork, nur in Skills; die braucht einen anderen Namen; das Glossar ändert sich im selben Schritt.

„Arbeitsstand“ bleibt, weil er ein eigener Begriff von Minimap ist und sich nicht kürzer sagen lässt. „Skill“ bleibt, weil Anbieter, Dateien und Hilfen im Netz es so nennen.

## Abnahmekriterien

- [ ] Die neuen Wörter stehen an allen Stellen des Katalogs, deutsch und englisch. Kein Ort der Oberfläche nennt noch das alte Wort.
  - Prüfung: standard · Suche im Katalog, Komponententests
- [ ] Das Glossar führt die neuen Wörter und nennt die alten unter „Avoid“.
  - Prüfung: review · Durchsicht
- [ ] Wer „Verdichten“ oder „Pull Request“ in die Suche tippt, findet Eintrag und Befehl trotzdem.
  - Prüfung: standard · Komponententest
- [ ] Kennungen, gespeicherte Daten und Texte der Anbieter bleiben unverändert.
  - Prüfung: critical · Durchsicht, vorhandene Tests

## Comments
