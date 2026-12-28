# 11: Pakete für Windows und Linux abnehmen

**What to build:** Die gebauten Pakete sind auf echten Rechnern installiert, gestartet und im Alltag benutzt, bevor das Release erscheint.

**Type:** review

**Status:** needs-triage

**Blocked by:** 08, 09, updates/06, release-workflow/04

## Abnahmekriterien

- [ ] Installer für Windows x64 und AppImage für Linux x64 stammen aus einem Lauf von „Pakete“ am Commit des Release; Commit und Prüfsummen stehen im Ticket.
- [ ] Windows: herunterladen, installieren (Warnung festhalten), starten, Projekt öffnen, Session starten, beenden, deinstallieren. Das Profil bleibt danach erhalten.
- [ ] Linux: herunterladen, ausführbar machen, starten, dieselben Schritte. Die Distribution steht dabei; fehlt dort etwas (etwa FUSE), steht es in den Release Notes.
- [ ] Agenten erreichen im Paket ihre Minimap-Werkzeuge.
- [ ] Der Nutzer hat etwa eine Stunde normal mit dem Paket gearbeitet. Jeder Befund ist behoben oder von ihm als bekannte Grenze angenommen.
- [ ] Nicht geprüfte Systeme sind genannt.

## Comments

- 2026-12-28, angelegt vom Delivery Manager für Phase 4 des ersten Release. Das Update von einer Version zur nächsten prüft updates/07 mit dem zweiten Release.
