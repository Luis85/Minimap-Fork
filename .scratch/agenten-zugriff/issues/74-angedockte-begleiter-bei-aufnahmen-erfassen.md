# 74: Angedockte Begleiter bei Aufnahmen erfassen

**What to build:** Bei einer Aufnahme für einen Agenten die Begleiter des nativen Chats in die Prüfung auf private Dateien einbeziehen. Die Regel für den Besitzer und die Tastatursteuerung bleiben unverändert.

**Type:** bug

**Blocked by:** –

**Status:** ready-for-agent

Nachtrag zu [65](65-minimaps-datenordner-bleibt-fuer-alle-ausser-dem-besitzer-zu.md), Hinweis der Leitung vom 27.12., 03:38 UTC. In der Probe auf `acd5a76a3e` zeigten Änderungen, Umgebung und Vorschau in einem geöffneten Chat den fiktiven Namen `Minimap/beispiel.txt` im Diff, in einer Dateiliste bzw. in einem Skript. In allen drei Fällen meldete das Fenster `{ entries: [], other: false }`. Für eine Session kennt der Hauptprozess selbst keine Dateipfade. Eine Aufnahme mit echten Daten wurde nicht versucht.

## Abnahmekriterien

- [ ] Die Prüfung sieht offene Begleiter neben dem Chat, ohne sie als modale Dialoge zu behandeln. Auch ein zweiter Begleiter in einem anderen Feld bleibt erfasst, wenn der erste schließt.
- [ ] Ein Begleiter, der zwischen den beiden Fragen der Aufnahme kurz erscheint, wird mitgeprüft. Einklappen und Schließen hinterlassen keine Meldung für spätere Aufnahmen.
- [ ] Der Hauptprozess berücksichtigt die Umgebung und einen abweichenden Arbeitsordner. Wenn private Dateien sichtbar sein können, gibt `view.capture` dem Agenten kein Bild. Der Besitzer kann weiterhin seine eigene Ansicht aufnehmen.
- [ ] Tests mit synthetischen Daten belegen den Schutz und den Fall ohne Begleiter.
