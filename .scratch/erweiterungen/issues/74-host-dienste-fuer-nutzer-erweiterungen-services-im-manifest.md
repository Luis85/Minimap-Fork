# 74: Host-Dienste für Nutzer-Erweiterungen: `services` im Manifest, gedeckt vom Vertrauen

**What to build:** Ein Nutzer-Plugin nennt im Manifest die Dienste (`services`) und die Operationen (`calls`), die es über die Fläche der API v1 hinaus braucht; die Vertrauensfrage zeigt beide, und das Vertrauen des Nutzers deckt sie (E138, E162, E183). Ohne beide Felder behält es genau die Fläche der API v1.

**Type:** task

**Blocked by:** 57, 65, 66, 67, 68, 52, agenten-zugriff/48

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 128, 137, 138, 162, 163, 164, 183, 189, 191

**Anforderungen:** A10

Kein Eintrag der Erlaubnisliste. Die Frage aus dem Status entscheidet E162: Ein Manifest ohne beide Felder behält genau die Fläche der API v1. Offen sind die Fragen 1 bis 3 der [Einordnung](../../architecture/research/einordnung/e-host-dienste.md): ob `settings.watch` und `platform.id` über `services` zu Nutzer-Plugins kommen (Empfehlung: ja), ob `publish` ein Dienst heißt (Empfehlung: nein, es hängt am Feld `events`) und ob die Sperre in der Breite von `guards.ts` gilt (Empfehlung: ja). Bis zur Antwort auf Frage 1 lädt für Nutzer-Plugins kein Dienstname. Die Wörter je Dienst und Operation legt dieses Ticket an (Befund 18 der ersten Prüfung). `loadData`, `saveData`, `log` und `publish` baut 75 (E128).

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] Ein Manifest ohne `services` und ohne `calls` bekommt genau die Fläche der API v1 (Tabelle „Die API v1 im Dienstmodell“ der Einordnung); eine bestehende Erweiterung läuft unverändert und fragt nicht neu (E162).
  - Prüfung: critical · Bestehende Tests der API laufen; Test mit einem Manifest ohne beide Felder · manual
- [ ] Für Nutzer-Plugins haben die geteilten Dienste die Breite der API v1: `files` nur Text, nur die aktive Umgebung, `update` nur mit `expect`; `profile` ein Dokument bis 1 MB; `log` nur Text. Bytes, Anlegen, Löschen, Verzeichnisse, Worktrees, gewählte Ordner, alle offenen Umgebungen und Meldedialoge fehlen im Typ (E163). Über die API v1 hinaus bekommen Nutzer-Plugins genau zwei Dinge: Änderungen der eigenen Einstellungen beobachten (`settings.watch`) und das Betriebssystem lesen (`platform.id`) (E189).
  - Prüfung: critical · Typtest; Test je Gurt aus `src/shared/extension-api/guards.ts` · manual
- [ ] Nennt ein Manifest `appFiles`, `pty`, `guests`, `attention`, `windows` oder `system`, lädt es nicht und nennt dafür einen geschlossenen Grund (E137, E163).
  - Prüfung: critical · Test je Name mit einem Manifest unter `fixtures/` · manual
- [ ] Die Sperre aus `guards.ts` (`blockedWrite`) gilt am Dienst `files` für jede Erweiterung, auch für Anlegen und Löschen durch eine Kern-Erweiterung (E163).
  - Prüfung: critical · Test je gesperrtem Pfad mit Kern-Erweiterung und Nutzer-Plugin · manual
- [ ] Die Vertrauensfrage und die Liste der Erweiterungen nennen Dienste und Operationen als Wörter aus dem Katalog `src/shared/i18n/`; eine Frage je Dienst gibt es nicht.
  - Prüfung: review · Komponententest; Live-Prüfung (`npm run live`) in beiden Sprachen, kein Hinweissatz · manual
- [ ] Ändern sich `services` oder `calls` eines Manifests, ändert sich der Inhalts-Hash, und die Vertrauensfrage kommt erneut; bis dahin läuft die Erweiterung nicht.
  - Prüfung: critical · Test: Manifest ändern, Erweiterung startet erst nach neuem Vertrauen · manual
- [ ] Eine Erweiterung aus den Nutzerdaten, die `services` oder `calls` nennt, startet erst nach der Vertrauensfrage; der Entwicklungsordner bleibt ausgenommen (E164).
  - Prüfung: critical · Test je Herkunft: Umgebung, Nutzerdaten, Entwicklungsordner · manual
- [ ] Die generierten Typen von `packages/extension-api`, `docs/erweiterungs-api.md` und `docs/breaking-changes.md` sind nachgezogen.
  - Prüfung: standard · Regeltest der generierten Typen; Dokumente im Diff · manual

## Comments
