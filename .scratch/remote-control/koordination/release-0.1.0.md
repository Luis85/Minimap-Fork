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

## Durchsicht der 77 Tickets (30.12.2026, 18:09 Uhr)

Grundlage: Kriterien und Kommentare in `release/0.1.0` und im Fork (`01ea15eef2`). Abgehaktes ist nicht noch einmal nachgeprüft. Geschlossen wird nur durch den Nutzer.

- **Alle Kriterien abgehakt (23):** testing/10, 27; infrastructure/11; setup-onboarding/01, 02, 03, 05; app-rahmen/32, 53; dateien/24, 28, 31; terminal/25, 54; sessions/46; security/06 bis 10; compliance/01; reliability/11; remote-control/445.
- **Nur ein Nachweis fehlt, ohne neuen Code (4):** testarchitektur/52; app-rahmen/33; daten-und-persistenz/09; infrastructure/12 (grüner Lauf der vier E2E-Stufen).
- **Von Hand an einem Windows-Rechner, am besten in einer Sitzung mit dem fertigen Paket (6):** testarchitektur/09, 16; terminal/12; prozesse-und-zusammenbau/08; app-rahmen/17, 19.
- **Muss rein (35):** release/01 bis 06, 08 bis 11; security/05; updates/02 bis 06; native-agent-sessions/122, 123, 127; remote-control/461, 351, 353, 356, 384, 436, 465, 339, 357, 358, 311 Teil 1, 366, 370, 398, 399, 430. Für updates/02 bis 06 sowie release/04, 05, 08 und 10 liegt schon Arbeit im Fork; ihre Kästchen sind dort nur bei updates/06 abgehakt.
- **Nach 0.1.0 (9):** testarchitektur/10 und prozesse-und-zusammenbau/09 (macOS, kein Paket in 0.1.0); terminal/17 bis 21 (zehn Sessions, braucht einen Windows-Rechner mit 16 GB); release/07 (externe Nutzer); updates/07 (echtes Update, geht erst mit dem zweiten Release).

**Vom Nutzer entschieden (30.12.2026, 18:59 Uhr, „accepted“ zu den vier Punkten):** (1) macOS ganz nach 0.1.0; rote macOS-Prüfungen halten das Release nicht auf, stehen aber in den Notes. (2) Messung mit zehn Sessions nach 0.1.0, in den Notes als nicht gemessen genannt. (3) Probe mit externen Nutzern nach dem Early Access. (4) release/06 geteilt: Vorlagen und FAQ vor 0.1.0, Diagnose-Export danach als eigenes Ticket (release/13). updates/07 folgt mit dem zweiten Release.

**Nachtrag, 18:10 Uhr:** codex-2 arbeitet wieder, sichert seine Stände und behält 122. codex-1 führt den gemeinsamen Stand zusammen; 26 Konfliktdateien sind nach seiner Angabe aufgelöst, die Typprüfung lief noch. Zwei Verdachte in `main`, noch nicht nachgestellt: remote-control/490 (`old-chats.ts`, das Ende anderer Chats kann für die ältere App unsichtbar werden) und 491 (Zeitfenster beim stillen Entwicklungsupdate). 490 (zuvor 482) ist inzwischen mit Tests bestätigt (19:16 Uhr): Die jüngste Runde eines anderen Chats bleibt auf der Platte, fehlt aber in einer älteren App. Vom Nutzer entschieden (19:23 Uhr): vor 0.1.0 beheben, Phase B, durch codex-1. Beide Nummern sind vergeben, die Tickets schreibt codex-1 im Fork.

**Neuer Befund:** Der nächtliche E2E-Lauf (`electron-e2e.yml`) auf `main` ist in den letzten fünf Nächten rot; release/01 verlangt ihn grün am Release-Commit. Letzte Nacht (`29965edfef`, vor #372) scheiterten nur macOS-Jobs: Browser-Rauchtest (Abbruch nach 20 Minuten) und Electron 1/3 mit drei Fällen in `kern-ohne-fenster` und `sessions-ohne-fenster`. In der Nacht zum 29.12. waren auch Mutationstests und die Probe zum Entfernen von `inbox` rot. Der erste nächtliche Lauf mit #372 steht noch aus.

## Offen und ehrlich

- Bekannt am Server: kurze Stillstände um 1,2 s beim Abruf vom Handy, Ursache nicht belegt.
- Am 30.12.2026, 17:35 Uhr, stand der Server (`2fd2f5a883`) zweimal still, 8,9 und 11,4 s der Hauptthread mit voller Rechenzeit (von außen über `/proc` gemessen), eine Sekunde nach dem Entfernen von Worktrees; kurz danach wurden 113 örtliche Branches gelöscht. Zusammenhang wahrscheinlich, die rechnende Funktion ist offen. Vor 0.1.0 auf dem neuen Stand an einer Kopie nachstellen: mehrere Worktrees und viele Branches entfernen.
- Zweiter Verdacht zu denselben Halten (Integration): ein Chatverlauf mit 853 MB, dessen Zug kurz davor endete. Nachgelesen am 30.12.: Eine Stelle, die ihn am Stück liest, ist nicht gefunden, aber nicht alle Leser sind durchgesehen (Einzelheiten in 350). Der Verbrauchsleser liest eine bekannte, nur gewachsene Datei ab der letzten Stelle weiter. Die Messung an der Kopie deshalb auch mit einem Verlauf dieser Größe, getrennt vom Entfernen der Worktrees.
- Nicht in 0.1.0: 376 bis 378, 380 mit 386, 352, 467 bis 469 sowie alles für 0.1.2 und später.
