# 25: PR-Beschreibung mit Outcome und Bild zuerst

**What to build:** Die Beschreibung eines Pull Requests sagt oben in Alltagssprache, was gebaut wird, was es bringt und welcher Outcome erreicht werden soll, zeigt danach ein Bild und hält Details für Reviewer knapp darunter.

**Type:** task

**Blocked by:** None

**Status:** claimed

## Abnahmekriterien

- [ ] `PULL_REQUEST_TEMPLATE.md` beginnt mit Was, Nutzen und Outcome, danach folgt das Bild; ohne Bild bleibt kein Platzhalter.
  - Prüfung: standard · Neuer Datensatz aus der Vorlage zeigt die drei Zeilen und keinen leeren Bildabschnitt · studio
- [ ] Änderungen und Prüfung stehen eingeklappt und knapp darunter; Tickets, „Von Hand prüfen“ und „Offen“ bleiben sichtbar.
  - Prüfung: standard · GitHub stellt die Beschreibung des eigenen PRs so dar · manual
- [ ] Die Skills, die Beschreibungen schreiben, erzeugen diese Form und halten sie aktuell.
  - Prüfung: review · `start-pr`, `update-pr`, `prepare-pr-review`, `ready-for-feedback-pr` und `idea` folgen der Vorlage · manual
- [ ] Ein Befehl legt ein Bild außerhalb der Branches ab und gibt den Verweis aus; das Bild bleibt nach dem Löschen des Branches abrufbar und vergrößert keinen Klon.
  - Prüfung: standard · Unit-Test gegen ein Bare-Repository, Abruf der Adresse ohne Anmeldung · studio
- [ ] App und Skripte lesen Tickets, ID und offene Punkte aus der neuen Form.
  - Prüfung: standard · Tests zu Datensatz und App mit der Vorlage · studio

## Comments

- 2026-12-24: Wunsch des Nutzers: „Unsere PRs sind häufig eine Wall of Text, es ist manchmal schwer den outcome zu erfassen. Wenn möglich sollte der PR auch um Screenshots der Clickdummies oder sonstiger Visualisierungen ergänzt werden.“
