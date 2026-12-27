---
stage: verify
---

# 74: Angedockte Begleiter bei Aufnahmen erfassen

**What to build:** Bei einer Aufnahme für einen Agenten die Begleiter des nativen Chats in die Prüfung auf private Dateien einbeziehen. Die Regel für den Besitzer und die Tastatursteuerung bleiben unverändert.

**Type:** bug

**Blocked by:** –

**Status:** ready-for-agent

Nachtrag zu [65](65-minimaps-datenordner-bleibt-fuer-alle-ausser-dem-besitzer-zu.md), Hinweis der Leitung vom 27.12., 03:38 UTC. In der Probe auf `acd5a76a3e` zeigten Änderungen, Umgebung und Vorschau in einem geöffneten Chat den fiktiven Namen `Minimap/beispiel.txt` im Diff, in einer Dateiliste bzw. in einem Skript. In allen drei Fällen meldete das Fenster `{ entries: [], other: false }`. Für eine Session kennt der Hauptprozess selbst keine Dateipfade. Eine Aufnahme mit echten Daten wurde nicht versucht.

## Abnahmekriterien

- [x] Die Prüfung sieht offene Begleiter neben dem Chat, ohne sie als modale Dialoge zu behandeln. Auch ein zweiter Begleiter in einem anderen Feld bleibt erfasst, wenn der erste schließt.
- [x] Ein Begleiter, der zwischen den beiden Fragen der Aufnahme kurz erscheint, wird mitgeprüft. Einklappen und Schließen hinterlassen keine Meldung für spätere Aufnahmen.
- [x] Der Hauptprozess berücksichtigt die Umgebung und einen abweichenden Arbeitsordner. Wenn private Dateien sichtbar sein können, gibt `view.capture` dem Agenten kein Bild. Der Besitzer kann weiterhin seine eigene Ansicht aufnehmen.
- [x] Tests mit synthetischen Daten belegen den Schutz und den Fall ohne Begleiter.

## Prüfung

- Fenster und Begleiter: `tests/unit/renderer/src/components/sessions/NativeWorkspace.test.ts` zeigt den Namen in allen drei Flächen, prüft zusätzlich einen abweichenden Antwortordner und das Ein- und Ausklappen.
- Zeit zwischen den Fragen und mehrere Felder: `tests/unit/renderer/src/stores/shown-files.test.ts` prüft auch den unbekannten Ordner und die Tastaturzuständigkeit.
- Tor: `tests/unit/main/data-folder/shown.platform.test.ts` prüft die Aufnahme für Besitzer und Agenten mit privaten und unbeteiligten Arbeitsordnern. Linux, synthetische Daten. Keine Sichtprüfung auf Windows oder macOS.

## Grenzen

Begleiter melden die Arbeitsordner und die bekannten Dateipfade. Sie erkennen keine Dateinamen in beliebigem Freitext, etwa in einem Skript, das über einen Verweis auf eine Datei im Datenordner zeigt. Auch jenseits der ersten 5.000 verschiedenen Einträge werden nur noch die Ordner geprüft. Die Prüfung eines Ordners erkennt keinen Verweis in einer ausgelassenen Zeile auf ein Ziel außerhalb des Ordners. Weitere Flächen verfolgt [75](75-aufnahmeflaechen-vollstaendig-melden.md).
