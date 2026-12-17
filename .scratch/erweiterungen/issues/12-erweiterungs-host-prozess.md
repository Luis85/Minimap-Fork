---
stage: build
---
# 12: Erweiterungs-Host-Prozess, Vertrag ext.<id> und Fehlerverhalten

**What to build:** Startet die Haupt-Teile der Nutzer-Erweiterungen in einem gemeinsamen `utilityProcess`, verbindet ihren Vertragsbereich `ext.<id>.*` per MessagePort mit dem Renderer-Teil und regelt Absturz, Neustart und abgesicherten Start (Q12, Q20, Q23).

**Type:** task

**Blocked by:** 10, architecture/115

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), [Architektur](../specs/architektur.md).

## Abnahmekriterien

- [ ] Haupt-Teile laufen im Erweiterungs-Host; Aufrufe in beide Richtungen werden auf beiden Seiten mit denselben Valibot-Schemas geprüft.
- [ ] Die API v1 erreicht der Host nur über den MessagePort zum Hauptprozess.
- [ ] Absturz oder Endlosschleife einer Erweiterung lässt das App-Fenster bedienbar; der Host startet einmal neu, danach wird die Erweiterung mit Grund aus geschlossener Menge abgeschaltet und leise gemeldet; ihre Einstellungen bleiben.
- [ ] Abgesicherter Start ohne Nutzer-Erweiterungen über Menü und Kommandozeilen-Schalter.
- [ ] E2E mit einer Probe-Erweiterung, die abstürzt.

## Comments

2026-12-17 (Orchestrator): Clickdummy 06 abgenommen: abgesicherter Start zeigt ein leises Wort „ohne Erweiterungen“ in der Statusleiste; Absturzmeldung ohne Aktionsknopf.

2026-12-17 (Orchestrator): Hinweise aus architecture/114: Der Host ruft `connectFrames(stream, { build })` mit demselben Build wie der Kern, dann `createApi(result.transport)`; bei `{ reason }` (z. B. `build-mismatch`) melden und enden, Neustart ist eine neue Verbindung. Ereignisse haben noch kein `clients`; `broadcaster` geht nur an Fenster. Handler-Fehler einer Nachricht vom Host stehen nur im Protokoll.

2026-12-17 (Orchestrator): Hinweise aus architecture/115: Einstieg `src/extension-host/index.ts` (ruft `connectToCore(process.parentPort)`) als eigenes Bündel bauen (z. B. `?modulePath`), Pfad an `electronHostSpawn(modulePath)`. Zusammenbau: `const ipc = extensionHostIpc(electronHostSpawn(path)); router.serve(ipc, { build, boot, scopes, opened }); const host = ipc.start(build)`, beide Male derselbe `build`, `host.dispose()` in den Lebenszyklus. Für Neustart fehlt am Handle von `start` ein `onExit` mit Exit-Code. Noch einzustellen: `stdio`/stderr-Weitergabe (wie PTY-Helfer), Protokoll beim Abbruch im Einstieg, was der Host nach `connectToCore` lädt. Fallow-Einstieg in .fallowrc.jsonc („gebaut ab erweiterungen/12“) prüfen. E2E muss belegen: Grund vor close() kommt an, `event.ports` im Hilfsprozess, Absturz schließt Verbindung.

2026-12-17 (Orchestrator): Hinweis aus 07: Prop `safeMode` und Ereignis `restart` an `SettingsExtensions` sind nicht verbunden; das Wort „ohne Erweiterungen“ in der Statusleiste fehlt noch.

2026-12-17 (Orchestrator): Hinweise aus 09: Nach `slow-consumer` neue Übergabe, dann `catchUp(events, cursor, handle)` (src/shared/extension-api/catch-up.ts) mit der letzten id; bei `expired` Stand neu lesen. `load-failed` aus `lazyExtension` ist das Signal, eine Erweiterung mit Grund abzuschalten.

2026-12-17 (Orchestrator): Hinweis aus 10: `mainEntries()` in src/main/ipc/plugins/user-extensions.ts liefert die Einträge für die Übergabe an den Host; der Haupt-Teil wird noch nicht gestartet.

2026-12-17 (Orchestrator): Hinweise aus 11: `mainEntries()` liefert nur Nutzerdaten-Erweiterungen; vertraute Ordner-Erweiterungen mit `main` stehen in `folders` (je `scope`: `root`, `ready` mit `digests`). Beim Start eines Haupt-Teils aus dem Ordner die Bytes gegen `digests` prüfen (wie `readTrusted` fürs Protokoll), sonst läuft zwischen Liste und Start ungeprüfter Code. Abgesicherter Start startet einfach nichts aus `folder`.

2026-12-17 (Orchestrator): gebaut in Welle 19 (Lauf PR #49), Prüfung am Ende. Commits 306092829, 87dc9e02c, 7460242a2, 1282dc9f1, 83f077a55, 658985c72, f4568e5d5, 695595f22, b99ce19be, 52fba7447. Host-Prozess (`src/extension-host/run.ts`, eigenes Bündel `out/main/extension-host.js`), Aufsicht mit Ping 5 s/10 s, ein Neustart, dann Abschalten der zuletzt aktiven Erweiterung mit `crashed` (nur im Speicher), Vertrag `ext.<id>.*` mit Standard-Schema auf beiden Seiten, abgesicherter Start über `--safe-mode` und Hilfe-Menü (über den Ablauf beim Beenden), Wort „ohne Erweiterungen“ in der Statusleiste. check:fast: Vitest 9821 grün; Typen grün (E2E nach Fix), oxlint und vue-tsc einzeln grün; quality:change und fallow-Grenzen ohne Befund; electron-vite build grün. E2E-Journey `16-minimap-einstellen/erweiterung-abgestuerzt` geschrieben, läuft am Ende. Abweichungen: Absturzmeldung erreicht nur Fenster, die beim Absturz offen sind; slow-consumer führt zum Neustart des Hosts; Build-Kennung = App-Version; Haupt-Teile aktivieren beim Host-Start (nicht lazy); `uses` im Host nicht beachtet; Handler ohne `environment`; Haupt-Teil muss ein ESM-Bündel ohne relative Importe sein; abgebrochene Rückfrage lässt den Neustart-Wunsch hängen; geteiltes Chunk 1,2 MB. **Für das Review:** prüfen, ob der Start eines Haupt-Teils aus einem vertrauten Ordner die Bytes gegen `digests` prüft (Hinweis aus 11).
