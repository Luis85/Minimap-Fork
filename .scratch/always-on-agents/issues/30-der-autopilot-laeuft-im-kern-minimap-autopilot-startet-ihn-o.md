# 30: Der Autopilot läuft im Kern; `minimap autopilot` startet ihn oder verbindet sich

**What to build:** Der Autopilot je Ordner nutzt das Session-Register des Kerns statt eines eigenen Prozesses, und `minimap autopilot <Ordner>` startet den Kern oder schaltet den Autopiloten in einem laufenden Kern ein.

**Type:** task

**Blocked by:** sessions/73, sessions/74, agenten-zugriff/33

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5 · Entscheidungen 73, 98, 105, 143

**Anforderungen:** A1, A9, A25

Im ersten Inkrement bleibt `minimap autopilot`, wie er ist (E14, agenten-zugriff/32). Die Sperre je Ordner wirkt nach Pull Request #333 auch in `src/main/workflows/triggers/`; dieses Ticket baut auf dessen Stand.

**Wartet auf:** Pull Request #333 (Autopiloten) in `main` (E143)

## Abnahmekriterien

- [ ] Der Autopilot führt seine Sessions über das Register; einen eigenen Prozess mit eigenem Register und die Sperre je Ordner gibt es nicht mehr.
  - Prüfung: standard · Die bestehenden Tests des Autopiloten laufen gegen den Kern · manual
- [ ] Ohne laufenden Kern startet `minimap autopilot <Ordner>` ihn im Vordergrund wie `minimap serve --folder <Ordner>` und schaltet den Autopiloten ein. Läuft schon ein Kern, schaltet der Befehl ihn dort für den Ordner ein und meldet das als Wort.
  - Prüfung: standard · E2E beider Wege gegen ein eigenes Profil · manual
- [ ] Nach einem Neustart beginnt der Autopilot erst, wenn der Abgleich aus sessions/74 für seinen Ordner fertig ist (E105).
  - Prüfung: critical · Test: offener Eintrag `unclear`, kein neuer Start · manual
- [ ] Ausgabe und Exitcodes des Befehls bleiben, wie ADR `0030-minimap-ohne-fenster` sie nennt; jede Abweichung steht in einem Nachtrag zum ADR.
  - Prüfung: review · Vergleich mit dem ADR · manual

## Comments
