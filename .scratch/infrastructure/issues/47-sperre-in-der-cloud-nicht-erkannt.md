# 47: Die Sperre für schwere Läufe erkennt in manchen Containern den eigenen Vorfahren nicht

**What to build:** Ein verschachtelter schwerer Lauf wartet auch in einem Container nie auf sich selbst.

**Type:** bug

**Status:** needs-triage

Verwandt: infrastructure/46

## Was passiert

In der Cloud-Umgebung von Codex steht nach dem Ende von `flock` in `/proc/<pid>/fdinfo` die PID 0, und `/proc/locks` zeigt die gehaltene Sperre nicht. `heldAbove` erkennt dann nicht, dass ein Vorfahre sie hält. Ein Lauf im Lauf könnte auf sich selbst warten. Zwei Fälle in `machine-lock.platform.test.ts` sind dort rot. Gemeldet von der Projektleitung am 31.12.2026, hier nicht nachgestellt.

## Bis dahin

Die Cloud läuft mit `MINIMAP_WARTESCHLANGE=aus`.

## Vorschlag

Der äußere Lauf gibt die Sperre an seine Kinder weiter, statt dass sie den Halter in `/proc` suchen.

## Acceptance criteria

- [ ] Ein Lauf unter einem Lauf, der die Sperre hält, beginnt sofort, auch wenn `/proc` den Halter nicht nennt.
  - Prüfung: standard · Test mit einem `/proc` ohne Halter · `machine-lock.platform.test.ts`
