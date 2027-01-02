# 74: Ein Bild für das Agentenprofil wählen

**What to build:** Auf Rechner und Handy kann ich einen Agenten an seinen Initialen, einem von neun Motiven oder einem eigenen Bild erkennen. Meine Auswahl bleibt im Projekt erhalten.

**Type:** task

**Status:** needs-triage

## Abnahmekriterien

- [ ] Ohne Bild erscheinen die Initialen oder das bisherige Symbol. Die Auswahl zeigt den tatsächlichen Zustand und lässt sich zurücksetzen.
  - Prüfung: standard · Komponententest für Markierung und Rücksetzen · manual
- [ ] Alle neun Motive und ein eigenes Foto lassen sich im Profil speichern. Nach erneutem Öffnen zeigen Rechner und Handy dieselbe Auswahl.
  - Prüfung: standard · Auf dem Rechner wählen, auf dem Handy öffnen und dort ändern · manual
- [ ] Der Import schneidet das Bild quadratisch zu und entfernt Metadaten. Ein unlesbares oder zu großes Bild lässt Profil und Rolle intakt.
  - Prüfung: review · Metadaten entfernen und ungültige Bildgrößen vor dem Dekodieren abweisen · manual
- [ ] Beim Aktualisieren der Listen überträgt das Handy dasselbe Foto nur einmal je Bildinhalt. Der Zugriff bleibt an die Berechtigung für das Projekt gebunden.
  - Prüfung: review · Anfragezahl und Leserechte am Handy prüfen · manual

## Comments

- 02.01.2027, Codex 1 · Nutzerauftrag für [Fork #65](https://github.com/Luis85/Minimap-Fork/pull/65). Die Anzeige vor jeder Session bleibt [remote-control/282](../../remote-control/issues/282-bild-des-agenten-vor-jeder-session.md) zusammen mit der Agentenwahl in 268 vorbehalten.
- 02.01.2027, Codex 1 · In Fork #65 umgesetzt. Die Tests in `agent-avatars/` und `InboxProfileDialogs.test.ts` prüfen Auswahl, Symbol und Zurücksetzen. `agent-profiles/read.test.ts` deckt beide Profilversionen ab. `inbox-agents.test.ts` und `phone/api/avatars.node.test.ts` prüfen Rechte und wiederholte Abrufe. Die Prüfung am gekoppelten Handy und die abschließende Abnahme stehen aus, daher bleiben die Kriterien offen.
