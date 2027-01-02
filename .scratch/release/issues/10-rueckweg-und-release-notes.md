# 10: Rückweg und Release Notes

**What to build:** Wer das Release installiert, weiß vorher, was neu ist, was bekannt nicht geht und was beim Zurückwechseln auf eine ältere Fassung passiert.

**Type:** task

**Status:** needs-triage

**Blocked by:** 09

## Abnahmekriterien

- [ ] Der Rückweg ist an einer Kopie eines umgezogenen Profils ausprobiert: ältere Fassung starten, arbeiten, wieder zur neuen wechseln. Der Text beschreibt das Beobachtete, nicht das Erwartete.
- [ ] Er nennt mindestens, was die ältere Fassung nicht sieht, welche widerrufenen Rechte und abgeschalteten Server dort wieder gelten und wie man das Profil vorher sichert.
- [ ] Die Release Notes nennen Neues, bekannte Grenzen, die Warnung von Windows bei der ersten Installation, das fehlende Paket für macOS und den Weg zum Feedback.
- [ ] Sie sagen, was zu tun ist, wenn ein Update nach der Übergabe an den Installer scheitert: Minimap von Hand neu installieren; das Profil bleibt erhalten (gemessen in updates/06).
- [ ] Sie sind verständlich, ohne Ticketnummern zu kennen, und liegen für den Release-Entwurf (release-workflow/04) bereit.

## Comments

- 2026-12-28, angelegt vom Delivery Manager für Phase 4 des ersten Release.
- 2026-12-29, Delivery Manager: Beobachtet mit den Lesefunktionen der älteren Fassungen: Nach der Nutzung der neuen Fassung zeigt Beta 9 keine Chats mehr, wegen `contextUsage.current` in der Chat-Datei; `90a470280c` nicht mehr, sobald ein Chat `allowsAll` trägt. Überschrieben wird die Datei laut Code nicht. Workflows (Läufe, Auslöser, Freigaben) und die Ansicht der Inbox können in Beta 9 ebenfalls ausfallen. Textvorschlag des Product Managers: „Nach dem Update zeigt eine ältere Version deine Chats nicht mehr an. Wenn du zurückwechseln willst, sichere vorher deinen Profilordner.“ Dazu den Ort des Profilordners je System nennen und das Zurückspielen an einem Beispielprofil proben. Eine Sicherung durch die App selbst steht in 12.

- 2026-12-29, Leitung: Entwurf für den Abschnitt zur Sicherung, aus der Umzugsprobe von #372 (`8def87ec13`, erfundene Daten, Linux). Der Nutzer nimmt ihn bei der Abnahme an.

  > **Vor dem Update sichern / zurück auf die ältere Version**
  >
  > Beende Minimap und kopiere den ganzen Datenordner: unter Windows `%APPDATA%\Minimap`, unter Linux `~/.config/Minimap`. Beim ersten Start bekommt jeder Chat eine eigene Datei; der bisherige Bestand bleibt daneben liegen. Willst du zurück auf Beta 9, beende Minimap und installiere sie wieder: Sie zeigt deine Chats im Stand vor dem Update, ohne das, was danach dazukam. Hattest du zwischendurch eine Entwicklungsversion, spiele dafür die Sicherung aus der Zeit von Beta 9 zurück. Nach dem Zurückspielen gilt alles wie am Tag der Sicherung, auch Handys, die du seitdem entfernt hast; entferne sie dann noch einmal.

- 29.12.2026 · Zweisprachiger [Entwurf für 0.1.0](../../../docs/releases/0.1.0.md). Laut `docs/howto/release-entwurf.md` Schritt 5 von Hand in den Platzhalter in `scripts/lib/release-candidate.mjs` einfügen. Downloadnamen, Prüfsummen und Herkunftsnachweis aus dem Workflow beibehalten.
- Nach #372 prüfen: eigene Datei je Chat, Erhalt des bisherigen Bestands und Anzeige beim Rückweg auf Beta 9. Grundlage ist die oben dokumentierte Linux-Probe mit Beispieldaten. Auch Handy-Kopplung und Rechte nach dem Merge gegenlesen. Für alte Freigaben und MCP-Server gilt der Hinweis in `docs/breaking-changes.md` zu den neun Einstellungen mit Rechten. Pfade und Neuinstallation nach `docs/howto/update-wiederherstellen.md`. Keine erneute Profilprobe oder Windows-Abnahme durch Codex 1.
