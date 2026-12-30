---
stage: verify
---

# 323: Backlog: „Arbeit“ statt „PR“, „Übernehmen“ statt „Mergen“

**What to build:** Das Backlog am Handy spricht in einfachen Wörtern statt in Fachwörtern aus Git und GitHub.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-118 · Verwandt: 279, 280, 315 (gebaut, noch mit alten Wörtern), 316, 319 bis 322, 325

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Backlog-Konzept (`prototype/backlog-konzept/konzept.md`), vom Nutzer am 27.12.2026 nach dem Clickdummy bestätigt. Der Nutzer: „Wir wollen nicht von PRs reden, lieber von Fortschritt oder Arbeit“

**Nutzen:** Man versteht die Liste, ohne Git zu kennen.

## Befund

- Konzept K11, Entscheidung E10. Gilt ab dem ersten Schritt, damit keine Beschriftung zweimal geändert wird.
- Das Glossar kennt schon „Arbeitsstand“ (Work Context) und beschreibt das Backlog mit den alten Gruppen.

## Abnahmekriterien

- [x] Die Ansicht heißt „Arbeit“, auf Englisch „Work“.
  - Prüfung: standard · Komponententest · Nutzer
- [x] Beschriftungen, Hinweise und Texte für Vorleser des Backlogs enthalten auf Deutsch und Englisch weder „PR“ noch „Pull Request“. Von Menschen oder Agenten geschriebene Titel und Beschreibungen bleiben unverändert.
  - Prüfung: standard · Test über die Texte
- [ ] Es heißt „Fertig zum Übernehmen“ (bisher Bereit zum Merge), „Übernehmen“ (Mergen), „Übernommen“ (Gemergt), „Konflikt lösen“ (Konflikt mit der Basis), „Prüfung fehlgeschlagen“ (CI ist rot) und „Nach Aufbau“ (Nach Branches). Englisch ersetzt dieselben Wörter.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Nummer und genauer Ziel-Branch stehen weiter in den Details und in der Rückfrage vor dem Übernehmen.
  - Prüfung: standard · Komponententest
- [x] `GLOSSARY.md` erklärt „Arbeit“ und grenzt sie vom „Arbeitsstand“ ab; der Eintrag „Backlog (Handyseite)“ passt zum neuen Aufbau.
  - Prüfung: review · Durchsicht

## Comments

- 27.12.2026, Feedback: Annahme: Es geht um das Backlog samt geöffneter Arbeit. Chat, Mindmap und Rechner behalten ihre Wörter, bis der Nutzer es anders will.
- 27.12.2026, Feedback: Vorschlag: noch vor dem Push von 279, 280 und 315 einarbeiten oder direkt danach.
- 27.12.2026, Projektleitung: Freigegeben, **vor dem Push von 279, 280 und 315**, damit sich keine Beschriftung zweimal ändert. Es bleibt beim Backlog samt geöffneter Arbeit; Chat, Mindmap und Rechner behalten ihre Wörter.
- 27.12.2026, Projektleitung: Der Nutzer will „Arbeit“ auch in Chat und Mindmap. Das bleibt aus diesem Ticket heraus und kommt mit 249 in Etappe 1, weil er den Wortlaut zuerst im Clickdummy sehen soll. Der Umfang hier ändert sich nicht.
- 28.12.2026, Umsetzung: **Gebaut,** im Push mit 279, 280 und 315. Alle Wörter des Backlogs stehen jetzt in einem eigenen Teil des Katalogs (`remote-pulls.ts`, deutsch und englisch); ein Test prüft beide Sprachen auf „PR“, „Pull Request“, „Merge“ und „CI“.
  - „Konflikt lösen“ und „Fertig zum Übernehmen“ erscheinen erst mit 316, „Nach Aufbau“ mit 319.
  - **Name der Ansicht:** Tab und Kopf heißen weiter „Backlog“. „Arbeit“ als Name braucht das Gegenstück „Features“ und kommt mit dem Pill-Knopf aus 325. Soll es schon vorher so heißen, bitte sagen.
  - **Grenze:** Chat und Mindmap nennen weiter „Pull Request“, wie festgelegt.
- 28.12.2026, Umsetzung: Gepusht mit `aeea5bf88c`, `Entwurf grün` im Lauf 52185262537, die App läuft darauf. Offen: der Name der Ansicht (325) und die Wörter, die mit 316 und 319 kommen.
- 28.12.2026, Umsetzung: Der Name der Ansicht ist mit 325 da: Der Knopf wechselt zwischen „Arbeit“ und „Features“ (`0f605a6ca9`).
