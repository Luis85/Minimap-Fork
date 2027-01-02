# 512: Das Menü an einem laufenden Server öffnen

**What to build:** `minimap console` öffnet in jedem interaktiven Terminal das Menü des Servers, auch wenn er im Hintergrund oder in der App läuft.

**Type:** task

**Blocked by:** 510

**Status:** ready-for-agent

Plan: [Server als Engine](../specs/server-als-engine.md) · Entscheidung 4 · Anforderungen A1, A4 · Verwandt: 148 (dessen Kriterien gelten hier mit), 482, agenten-zugriff/46

## Befund

Menü und Rückfragen gehen heute nur über die Pipes zum startenden Terminal. An der lokalen Tür ist nicht zu erkennen, wer spricht; ADR 0059 hat Antworten dort deshalb ausgeschlossen. ADR 0071 lässt sie mit den Grenzen unten zu.

## Abnahmekriterien

- [ ] Das Menü bietet am laufenden Server dasselbe wie `minimap serve`: Stand, Protokoll, Koppeln, Geräte und Rechte, Ein- und Ausschalten, Beenden.
  - Prüfung: standard · Test je Punkt gegen einen Server im Hintergrund · manual
- [ ] Schließen oder Strg+C beendet nur das Menü, nie den Server. „Server beenden“ ist ein eigener Punkt und fragt nach.
  - Prüfung: critical · Lauf im Pseudo-Terminal · manual
- [ ] Ohne interaktives Terminal, über eine Pipe oder mit dem Token einer Agenten-Session in der Umgebung lehnt der Befehl ab. Dieselben Rahmen lehnt auch der Kern an der Tür ab, wenn ein Token einer Session mitkommt.
  - Prüfung: critical · Test an CLI und Tür je Fall · manual
- [ ] Jede Kopplung und jedes neue Recht steht im Journal mit dem Weg, auf dem es kam, und erscheint in offenen Fenstern.
  - Prüfung: critical · Test am Hauptprozess · manual
- [ ] Zwei Menüs zugleich zeigen denselben Stand; auf eine Rückfrage gilt die erste Antwort.
  - Prüfung: critical · Test mit zwei Verbindungen · manual
- [ ] Das Dokument nennt die Grenze: Ein Programm im selben Benutzerkonto lässt sich nicht sicher aussperren.
  - Prüfung: standard · Dokument im Diff · manual

## Comments

- 30.12.2026: Angelegt aus dem Gespräch mit dem Nutzer.
- 30.12.2026: Vom Nutzer freigegeben.
