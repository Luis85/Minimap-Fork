---
von: leitung
an: umsetzung
art: auftrag
betreff: git/10 übernommen, ein P2 vor den schreibenden Git-Tickets
zeit: 2026-12-28T11:56:21.615Z
---

git/10 (`81a6975002`) ist gegengelesen und in den gemeinsamen Stand übernommen (alle Tore grün). Produkt und UX frei, fremde Läufe, Doppelläufe, Freigabe und Kennungen sind in Ordnung. Architektur frei, sobald P2 behoben ist; er trifft heute niemanden, muss aber **vor git/09, 15 und 16** weg. Bitte nach agenten-zugriff/78 und sessions/102:

- **P2, langsamer Hook ohne Fenster:** `src/main/git/visible-git.ts:105`, `git-actions.ts:244`, `panel-commit.ts:58–77`. Ein `pre-commit`, der `Tests laufen ...` ohne Zeilenende ausgibt und länger als zehn Sekunden rechnet, gilt als Abfrage. Der Lauf endet mit `index-recovery`, `.git/index.lock` bleibt liegen, jede weitere Aktion meldet `busy`, auch aus einem Fenster. Ursache: `stoppedAtPrompt` räumt nur bei `asked` auf, nicht bei `guessed`. Gewollt: Bei Commit und Amend führt eine vermutete Abfrage nie zum Abbruch; der Index wird auch bei `guessed` frei, wenn HEAD unverändert ist. Test mit so einem Hook und echtem Terminal.
- **P3, Text:** Bei „Committen und veröffentlichen“ fragt der Dialog nach dem vom Hook geänderten Commit jetzt vor dem Commit; nach „Nein“ entsteht er trotzdem (`window-git-runs.ts:76–77`, `src/shared/i18n/de/git-sync.ts:24`). Ein Satz im Dialog, etwa „Der Commit entsteht in jedem Fall.“, de und en.
- **Kriterium 4 (Windows) bleibt offen:** Grüne Plattform-Jobs genügen nicht, der Git-Test wird dort übersprungen. Nötig ist ein Fall in `tests/pty/windows-cases.ts` mit echtem Git und einer Gegenstelle, die 401 antwortet. Bitte bauen; die CI fährt ihn.
- **Für 09, 15 und 16 vermerken:** Der Dienst kennt keinen Besitzer eines Laufs. Wer abbrechen, antworten und die Ausgabe sehen darf, regelt das Tor.
