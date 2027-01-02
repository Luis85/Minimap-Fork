# 12: Idee: Agenten einer VM oder Sandbox zuweisen

**What to build:** Auf jeder Maschine lassen sich Agenten einer VM oder Sandbox zuweisen, damit sie vom Rechner des Nutzers abgeschirmt arbeiten.

Plan: [Rechte und Werkzeuge der Agenten](../spec.md)

**Type:** task

**Status:** needs-triage

## Gedanke des Nutzers (2026-12-29)

„Ich möchte zukünftig die möglichkeit haben auf jeder Maschine Agenten einer VM/Sandbox zuweisen zu können um sie von meinem Rechner abzuschirmen.“ Gedacht als Feature oder Plugin.

## Abgrenzung

- [02](02-befehle-abschotten.md), [08](08-abschottung-linux.md) und [09](09-abschottung-macos-und-windows.md) begrenzen einzelne Befehle auf dem Rechner. Hier läuft der ganze Agent getrennt davon.
- [laufgrenzen/02](../../laufgrenzen/issues/02-umgebung-und-isolation.md) betrifft Umgebung und Isolation gestarteter Sessions und ist ebenfalls noch offen.
- Das [Sandbox-Projekt](../../sandbox-projekt/spec.md) ist ein Wegwerf-Ordner und schirmt nichts ab.

## Offene Fragen

- Kern oder Erweiterung?
- Wird je Agent, je Projekt oder je Session zugewiesen?
- Welche Technik je Betriebssystem, und was muss der Nutzer dafür installieren?
- Wie kommen Projektdateien, Git und die Anmeldung beim Anbieter hinein, ohne den Schutz aufzuheben?

## Abnahmekriterien

- [ ] Die offenen Fragen sind mit dem Nutzer geklärt, und daraus sind baubare Tickets geschnitten.
  - Prüfung: review · Entscheidung des Nutzers · Nutzer

## Comments

- 2026-12-29 · Als Gedanke festgehalten, nicht recherchiert.
