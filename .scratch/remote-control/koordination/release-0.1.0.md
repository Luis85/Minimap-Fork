# Release 0.1.0: Entwurf für den Pull Request

Schreibt nur die Projektleitung. Vorlage für den Text des Release-Entwurfs. Stand 30.12.2026, `main` auf `c80d8ae56e`. Umfang und Freigabekriterien stehen in `.scratch/releases/plan/0.1.0.md`; hier steht, in welcher Reihenfolge der Rest kommt.

## Schon in `main`

- #372: Remote Control am Handy, Server ohne Fenster, getrennte Dateien je Chat, sparsameres Lesen
- Phase 1 des Release-Stands: Schutz vor Datenverlust in Dateien, Entwürfen und Arbeitsständen

## Phasen, je ein eigener Entwurf

| Phase | Inhalt | Tickets | Stand | Prüfung vor dem Merge |
| --- | --- | --- | --- | --- |
| **A. Gemeinsamer Stand** | Release-Stand aus dem Fork mit `main` zusammenführen: Updates, Pakete, Datenschutz beim Schreiben | updates/02 bis 09, release/04, 05, 10 | Konflikte in 21 Dateien, noch nicht zusammengeführt | volle CI, Pakete auf drei Systemen, Gegenlesen von `app-data` und `native-sessions.ts` |
| **B. Nichts geht verloren** | Nachricht verloren oder doppelt; Lauf bricht bei unbekanntem Ereignis ab; gelöschter Arbeitsstand geht mit | native-agent-sessions/122 und 123, remote-control/461; dazu ein neues Ticket: über 50 Verweise gehen hinaus, die Runde fehlt danach im Verlauf (Fund von codex-2, Nummer folgt) | 122 war fast fertig, der letzte Stand lag nur bei codex-2 (ausgefallen) und wird gerade gesucht, gesichert ist `23fec2af14`; 461 örtlich fertig, ohne Pull Request; 123 noch nicht nachgestellt | unabhängige Prüfung je Ticket, Probe mit echter CLI |
| **C. Electron** | Umstellung auf 45.8.3 | release/05, Nr. 16 | vom Nutzer entschieden, nicht begonnen | Paketprobe, volle CI |
| **D. Probleme melden** | Feedback als GitHub-Issue, Vorlagen | release/06, release/08 | 08 in Arbeit | Datenschutz, Bedienung |
| **E. Reste am Handy** | Herkunft, Berichte, Abgleichzeile, kleine Punkte | remote-control/351, 353, 356, 384, 436, 465; 339, 357, 358; 311 Teil 1; 366, 370, 398, 399, 430 | nicht begonnen | Bilder bei 320 und 390 Pixel |
| **F. Abnahme** | Server läuft ab dem 30.12.2026 laufend auf `main`; Messung, Claude-Lauf über 30 Minuten, iPhone mit VoiceOver, saubere Rechner, Profilumzug | release/03, 07, 09, 11, remote-control/445 | wartet auf A bis E | durch den Nutzer |

Reihenfolge: B (122, 461) und A zuerst, dann C, D und E, zuletzt F.

## Was der Nutzer dazu braucht

- Vertrauliche Sicherheitsmeldungen auf GitHub einschalten (heute aus; nur wer das Repository verwaltet, kann das).
- Release Notes und Texte freigeben.
- Je Phase das Ja zum Merge, am Ende das Ja zur Veröffentlichung.

## Offen und ehrlich

- Die Liste der Tickets in `releases/plan/0.1.0.md` ist älter als dieser Plan. Welche davon schon erfüllt sind, ist nicht durchgesehen.
- Bekannt am Server: kurze Stillstände um 1,2 s beim Abruf vom Handy, Ursache nicht belegt.
- Am 30.12.2026, 17:35 Uhr, stand der Server (`2fd2f5a883`) zweimal still, 8,9 und 11,4 s mit voller Rechenzeit, eine Sekunde nach dem Entfernen von Worktrees; kurz danach wurden 113 örtliche Branches gelöscht. Zusammenhang wahrscheinlich, die rechnende Funktion ist offen. Vor 0.1.0 auf dem neuen Stand an einer Kopie nachstellen: mehrere Worktrees und viele Branches entfernen.
- Zweiter Verdacht zu denselben Halten (Integration): ein Chatverlauf mit 853 MB, dessen Zug kurz davor endete. Nachgelesen am 30.12.: Eine Stelle, die ihn am Stück liest, ist nicht gefunden, aber nicht alle Leser sind durchgesehen (Einzelheiten in 350). Der Verbrauchsleser liest eine bekannte, nur gewachsene Datei ab der letzten Stelle weiter. Die Messung an der Kopie deshalb auch mit einem Verlauf dieser Größe, getrennt vom Entfernen der Worktrees.
- Nicht in 0.1.0: 376 bis 378, 380 mit 386, 352, 467 bis 469 sowie alles für 0.1.2 und später.
