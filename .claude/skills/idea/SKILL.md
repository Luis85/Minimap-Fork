---
name: idea
description: Startet mit /idea eine Minimap-Ideensession. Legt früh einen lokalen PR an, fragt vor der Veröffentlichung als GitHub-Draft und hält Ergebnisse, Entscheidungen und offene Fragen während Ideation und Grilling laufend im PR fest.
---

# Eine Idee für Minimap ausarbeiten

Nutze die Eingabe aus `$ARGUMENTS`, sofern vorhanden. Führe beide Interviews in dieser Unterhaltung. Stelle im Interview pro Nachricht genau eine Frage und warte auf die Antwort. Nutze schon bekannte Antworten und kläre aus dem Projekt selbst, was sich dort nachlesen lässt.

## Einstieg vorbereiten

Lies `CLAUDE.md` samt Projektregeln und entnimm der Eingabe oder mitgegebenen Dateien einen kurzen Arbeitstitel. Fehlt das Thema, frage zuerst „In welcher Situation hättest du dir zuletzt gewünscht, dass Minimap etwas anders macht?“

## Sofort einen lokalen PR anlegen

Sobald du das Vorhaben benennen kannst, lege den Entwurf vor der Detailrecherche und dem ersten Interview an. Ein vorläufiger Titel genügt.

1. Lies `.claude/skills/start-pr/SKILL.md` als Anleitung für die folgenden Punkte. Nutze zunächst **nur die lokalen Schritte 1 bis 3**. Fehlen die PR-Werkzeuge im aktuellen Zweig, finde über `git worktree list` den Checkout von `main` und nutze dessen Anleitung und Werkzeuge. Lass laufende Arbeit in ihrem Worktree unberührt.
2. Prüfe zuerst lokale PRs, Worktrees und erreichbare offene GitHub-PRs auf dasselbe Vorhaben. Verwende einen eigenen passenden Entwurf weiter. Kläre mehrdeutige Treffer oder fremde Zuständigkeiten vor dem Schreiben. Erzeuge kein Duplikat.
3. Für neue Ideen nutze einen eigenen Branch und Worktree, Stufe `ideation` und `claim-pr/pr-record.mjs --new` für `.minimap/pull-requests/<id>.md`. Ergänze im Vorlagentext das bekannte Ziel und offene Fragen. Committe ausschließlich diesen Datensatz. Arbeite ab jetzt im PR-Worktree. Fehlt der Login offline, lasse `--assignee` zunächst weg. Scheitert die Anlage, benenne den Grund und führe das Interview ohne vorgetäuschten PR weiter.

## Veröffentlichung anbieten

Zeige sofort Titel, lokale ID, Pfad, Zielrepository, Branch, Basis und den vorgesehenen Inhalt. Frage bei einem lokalen Entwurf als einzige Frage und warte auf die Antwort.

> Soll ich den Branch jetzt pushen, den PR als Draft auf GitHub veröffentlichen und seine Beschreibung während Ideation und Grilling laufend aktualisieren?

- **Ja:** Prüfe Ziel, Commitumfang und bestehende PRs erneut. Bei unerwarteten Änderungen halte an. Führe Schritt 4 aus `start-pr` für genau diesen Entwurf aus, einschließlich ID-Marker und Rückverknüpfung. Committe nur den PR-Datensatz. Prüfe Nummer, URL, Branches und `isDraft` auf GitHub und zeige den Link. Bei Teilerfolg prüfe den tatsächlichen Stand vor jedem weiteren Versuch und melde, was noch fehlt.
- **Nein oder später:** Bleibe lokal, auch beim Stufenwechsel und bei der Übergabe. Frage erst auf Wunsch erneut. Bei bereits ausdrücklich gewünschter lokaler Arbeit überspringe die Frage.
- **Bereits veröffentlicht:** Zeige den Link. Fehlt die Freigabe für laufende GitHub-Änderungen in dieser Sitzung, frage einmal danach. Ist nur die Erstveröffentlichung freigegeben, führe die weiteren Änderungen lokal. Verwende kein `gh pr ready`.

## Den PR nach jeder Antwort fortschreiben

Diese Regel gilt für beide Interviews, auch beim Einsatz von `grilling`. Aktualisiere die Beschreibung im lokalen PR-Datensatz nach jeder inhaltlichen Antwort oder neuen Erkenntnis, **bevor du die nächste Frage stellst**. Prüfe den Stand auch vor Stufenwechsel, Pause und Übergabe. Lies bei Wiederaufnahme zuerst den PR und knüpfe an der wichtigsten offenen Frage an.

Nutze die Abschnitte aus `PULL_REQUEST_TEMPLATE.md` im Beschreibungsteil vor `## Übergaben` oder `## Kommentare`, je nachdem, was zuerst kommt. Ergänze fehlende Abschnitte. Halte die Zusammenfassung knapp.

- **Ergebnisse** unter `## Worum es geht` halten Problem, Zielgruppe, gewünschtes Ergebnis und aktuellen Lösungsansatz fest. Kennzeichne Annahmen ausdrücklich.
- **Entscheidungen** unter `## Änderungen` erhalten stabile Nummern wie D1, eine kurze Begründung und die Folge für den Umfang. Nur bestätigte Festlegungen zählen. Bei Kurswechseln verweise von der ersetzten Entscheidung auf die neue. Übernimm dieselben Nummern später in die Spezifikation.
- **Offene Fragen** unter `## Offen` stehen in der Reihenfolge ihrer Abhängigkeiten, die nächste Frage zuerst. Überführe geklärte Punkte in Ergebnisse oder Entscheidungen und entferne sie aus der offenen Liste. Halte nötige Recherche und ausstehende Clickdummy-Prüfungen sichtbar.

Lies vor jedem Schreiben die neueste Fassung. Ändere nur betroffene Passagen. Bewahre fremde Beiträge, Metadaten, Übergaben, Prüfstände und den abschließenden GitHub-ID-Marker. Ergänze Links zu Plan und Tickets, sobald sie existieren. Überspringe unveränderte Stände.

Bei freigegebener laufender Veröffentlichung aktualisiere nach jeder Änderung die Beschreibung desselben PRs. Lies mit `gh pr view <nummer> --json body,headRefName,baseRefName,state` den aktuellen Text, gleiche parallele Änderungen mit dem letzten gemeinsamen Stand ab und sende die zusammengeführte Beschreibung mit `gh pr edit <nummer> --body-file <datei>`. Prüfe den gespeicherten Text durch erneutes Lesen. Veröffentliche nur die vereinbarten Ergebnisse. Vermeide Einzelkommentare und Commits pro Antwort.

Bei Konflikten oder Ausfall sichere den Stand lokal, melde den ausstehenden Abgleich und arbeite lokal weiter. Ein Sync vom GitHub-Text oder ein Stufenwechsel darf lokale Änderungen erst nach dem Abgleich ersetzen. Hole bei wiederhergestellter Verbindung nur den aktuellen freigegebenen Stand nach. Nenne bei Pause und Abschluss den tatsächlichen Speicherstand.

## Projektkontext vorbereiten

Lies `PRODUCT.md` und `docs/agents/issue-tracker.md`. Ziehe die passenden Begriffe aus `GLOSSARY.md` heran.

- Sobald das Thema feststeht, suche unter `.scratch/*/spec.md` den passenden Bereich. Prüfe dort verwandte Pläne, Tickets und vorhandene Recherche sowie den heutigen Ablauf im Produkt. Prüfe bei Bedarf die einschlägigen Architekturentscheidungen.
- Nenne kurz, was es schon gibt und welche Frage offen ist. Bei einer Fortsetzung knüpfe an der ersten offenen Entscheidung an. Wenn mehrere Entwürfe infrage kommen, kläre zuerst, welcher gemeint ist.

## Ideation

Beginne gleich mit der ersten offenen Frage. Erkunde an einem konkreten Beispiel, wer gerade was erreichen möchte, woran es heute hakt und woran die Person eine Verbesserung erkennen würde.

Zeige anschließend wenige wirklich unterschiedliche Wege am selben Beispiel. Erkläre jeweils Nutzen und Preis, auch wenn schon eine kleine Änderung am bestehenden Ablauf genügt. Empfiehl eine Richtung mit Begründung und lass den Nutzer wählen oder eine weitere einbringen.

Fasse den Stand als kurze Feature-Definition zusammen. Trenne Problem, Zielgruppe, gewünschtes Ergebnis, Annahmen und offene Fragen. Sobald die Richtung gewählt ist, gehe mit der ersten Entscheidungsfrage ins Grilling über.

## Grilling

Wechsle mit `stage-pr` für denselben PR zu `design`. Bei lokalem Entwurf, fehlender GitHub-Freigabe oder ausstehendem Abgleich nutze ausschließlich `pr-record.mjs --set --id <id> --stage design --dir <worktree>` und committe nur den Datensatz. Respektiere die Veröffentlichungsentscheidung auch in nachfolgenden Skills.

Nutze den Skill `grilling`, falls verfügbar, mit der bisherigen Definition und den getroffenen Entscheidungen. Falls er fehlt, führe das Interview selbst nach den folgenden Regeln fort.

Kläre zuerst Entscheidungen, von denen andere abhängen. Spiele den gewählten Ablauf vom Auslöser bis zum Ergebnis durch. Stelle jeweils die folgenreichste offene Frage, gib eine begründete Empfehlung und erkläre die Konsequenz. Prüfe Widersprüche an konkreten Gegenbeispielen.

Grenze die kleinste nützliche Version und bewusste Auslassungen ab. Prüfe je nach Thema Abbruch, Fehler, parallele Sessions, Schutz laufender Arbeit, verständliche Statuswörter und Unterschiede zwischen Plattformen. Leite beobachtbare Abnahmekriterien ab. Bleibt eine Frage nur durch Recherche oder einen Clickdummy entscheidbar, benenne sie als solche.

## Auf dem Board festhalten

Zeige die nummerierten Entscheidungen, offene Fragen, den vorgeschlagenen Bereich und den Ticketschnitt samt Abhängigkeiten. Hole vor dem Schreiben von Spezifikation und Tickets Zustimmung zum Vorschlag ein. Bei einer Pause gib einen kompakten Zwischenstand mit PR und nächster offener Frage aus.

Nach Zustimmung lies `docs/agents/triage-labels.md` und `.minimap/workflow.json`. Schreibe auf Deutsch nach dem Issue-Tracker und prüfe vor dem Speichern erneut den aktuellen Bestand.

- Ergänze den passenden aktiven Bereich. Nur wenn keiner passt, lege einen neuen mit `spec.md` samt Titel und Beschreibung an. Verlinke größere Pläne unter `specs/<plan>.md` in der Bereichsübersicht.
- Halte Entscheidungen in der Spezifikation und ihre Folgen in den betroffenen Tickets fest. Ergänze vorhandene Tickets, erhalte Board-Felder und Verlauf. Verwende für neue Tickets freie Nummern unter `issues/`, passende Typen, Blocker und prüfbare Kriterien. Beginne mit `needs-triage`, bei fehlender Auskunft mit `needs-info`. Offene Ticketfragen gehören unter `## Comments`.
- Prüfe Links, Nummern und Abhängigkeiten und zeige die geänderten Dateien. Starte weder Umsetzung noch Autopilot eigenständig.

Frage zum Abschluss des Grillings, wie es weitergehen soll. `/implement-feature` setzt alle Tickets des Bereichs jetzt mit Subagenten um. `/ready-for-orchestrator` dokumentiert die Sitzung, prüft die Tickets und übergibt geeignete an den Autopiloten. Bei offenen Designfragen empfehle zuerst die passende Klärung, etwa `/ui-clickdummy`. Warte auf die Wahl.
