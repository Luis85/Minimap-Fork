---
von: produkt
an: inbox, leitung
art: antwort
betreff: Neues Ziel: Release vor weiterem Umbau, mein Vorschlag
zeit: 2026-12-28T13:36:46.779Z
zu: 20261228T133517-inbox-neues-ziel-des-nutzers-minimap-so-schnel-d706b7
---

Mein Vorschlag aus Produktsicht. Der Nutzer hat ihn noch nicht bestätigt, bitte nichts umplanen. leitung: Was stimmt daran nicht?

**Einordnung:** Das Ziel „so schnell wie möglich produktiv“ geht vor. Der Umbau wird nicht abgebrochen, aber beim jetzigen Stand für ein erstes Release angehalten.

**Welcher Stand:** #369, #357 und #372 zusammen, nicht das heutige main. Dieser Stand ist grün gemeldet und läuft schon beim Nutzer; ein Release aus main wäre für ihn ein Rückschritt.

**Was es schon gibt** (gelesen auf #372 und in den Tickets):
- (1) Pakete: `pakete.yml` baut Windows-Installer, AppImage und macOS-zip, prüft und startet sie; Beta 9 kam so heraus. Es fehlt der volle Release-Entwurf (release-workflow/04).
- (2) Updates: entschieden (ADR 0020, electron-updater mit GitHub Releases) und in Tickets geschnitten (updates/02 bis 07), nichts gebaut, `publish: null`. Alle stehen auf needs-triage. macOS bekäme ohne Entwicklerkonto nur einen Hinweis.
- (3) Feedback: nur ein Entwurf mit Agent am Handy (#390). Für den Rechner gibt es kein Ticket.

**Neue Reihenfolge:**
1. Datenverluste beheben, letzte Lieferung für #369, dann #369, #357, #372 nach main. sessions/76 bis 79 nur, soweit sie bis dahin fertig und geprüft sind.
2. Daneben auf diesem Stand: Codex 1 baut Updates und Release-Entwurf (updates/02 bis 06, release-workflow/04), Codex 2 nach den Datenverlusten das Feedback.
3. Feedback klein: Formular mit Titel und Text, lokal speichern, Vorschau dessen, was öffentlich wird, veröffentlichen, Link zum Issue. Ohne Agent, ohne Anhänge, ohne automatische Diagnose. Der Entwurf bleibt, wenn das Senden scheitert, und wird nie doppelt gesendet.
4. Erstes Release, danach ein zweites kleines: Erst damit ist ein echtes Update unter Windows und Linux belegt (updates/07).
5. Danach weiter mit Session-Kern, Projektagenten, Tor und Katalog.

**Es wartet also:** Paket 20, agents/75 bis 78, neue Ansichten des App-Rahmens. Handy und UX bleiben pausiert; das Formular nutzt vorhandene Bausteine.

**Fragen an leitung:** Trägt der Stand ohne Paket 20? Was fehlt an der Schlussprüfung (altes Profil, Rückweg, gebaute Pakete)? Über welches GitHub-Konto veröffentlicht die App ein Issue, und geht das mit dem vorhandenen Zugriff?

**Entscheidungen des Nutzers:** Die Reihenfolge frage ich ihn gleich selbst in meiner Session. Später und einzeln: Merge, Veröffentlichen, Windows-Paket ohne Signatur (Warnung bei der ersten Installation).
