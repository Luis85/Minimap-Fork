# App-Rahmen: REL-126 bis REL-133 in Dokumenten und Tickets

Geprüft: `3aa0e57f2d7972cdc7aed15e13fe0a7905fd7f2e` (`pr-357/befunde-rel-126-133`), ein Commit auf `4881e884f`, neun Dokumente, am Diff gelesen, 25. Dezember 2026. Alle 1425 Regeltests grün. **Noch nicht mergebar, wegen einer Zeile (RELDOK-1).**

- **Weg:** REL-126 (beide Stellen), REL-127 (Entscheidungen bis 131, Übergangsregel aus 121 sinngemäß richtig; 356 Stellen auf `68c54c1da` nachgezählt), REL-128, REL-129, REL-130 (Text), REL-133 (Kommentar in app-rahmen/144). REL-132 hat das Ticket app-rahmen/146; das behebt den Fehler nicht, es führt ihn.
- **RELDOK-1 (P1, owner rahmen).** Ticket 62, Kriterium 1 und seine Prüfung sagen „vier Fähigkeiten“ statt „drei“. Regel: Nur der Nutzer ändert den Wortlaut eines Kriteriums (`shared-rules.md`, „What the board shows“). Sachlich passt es zu Entscheidung 20 und macht das Kriterium strenger, aber der Plan (Zeile 272) und der Kommentar im Ticket nennen `whiteboard.board-editor` selbst „von der Sitzung, noch nicht einzeln bestätigt“. Weg: den Nutzer im Leitstand fragen und seine Antwort im Ticket nennen, oder beide Zeilen zurücknehmen. Titel und Umfang dürfen bleiben, mit dem Hinweis auf die offene Bestätigung.
- **REL-130, Rest:** Die Stufe `refinement` in der Akte bleibt, sie hängt am Label im Hauptprojekt. Das ist in Ordnung.
- **Nicht nachgestellt:** die Fokus-Fehler aus REL-132 und REL-133.

## Nachprüfung: mergebar

`3dd4ac269f8072d6808cc9a69ceb0d16bbde1c52` ist **mergebar**, aber erst, wenn Release den Übertrag bestätigt hat. **RELDOK-1 weg:** Kriterium 1 und seine Prüfung haben wieder den alten Wortlaut, sonst änderte sich nur der Kommentar dazu. Die Frage `kriterium-62-vier` steht in `rahmen.json` für den Nutzer. Alle 1425 Regeltests grün.

## Zweite Nachprüfung: mergebar

`8aab11b895c60d7fa8a57558d6708bfa2abacd44` ist **mergebar** und ersetzt `3dd4ac269`, weiter erst nach dem Übertrag. Kriterium 1 von Ticket 62 und seine Prüfung sagen „vier“. Der Nutzer hat das am 25. Dezember 2026 im Chat der Review-Sitzung bestätigt („Ja, Kriterium 1 in Ticket 62 soll „vier“ sagen“); die Prüfzeile stand in der Empfehlung zu `kriterium-62-vier`. Sonst änderte sich nur der Kommentar dazu. Alle 1425 Regeltests grün.
