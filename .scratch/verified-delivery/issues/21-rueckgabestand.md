---
stage: build
---

# 21: Prüfstand bei Rückgabe sichern

**What to build:** Den ursprünglichen Auftrag und jede Rückgabe separat und unveränderlich für die Wiederprüfung festhalten.

Plan: [Prüfen und Abnehmen](../spec.md), Q33, Q43, Q45, Q76. [Übergabe und Prüfwege](../../verified-delivery/specs/uebergabe.md).

**Type:** task

**Blocked by:** 05, 15, 20

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Jede Rückgabe hält den geprüften Code einschließlich geprüfter offener Änderungen, die Kriterien, Belege, Prüfnotizen und den damaligen Chatstand fest. Fehlende Quellen werden als solche kenntlich gemacht.
- [ ] Bei erfolgreicher Rückgabe bleiben der Prüfstand und die übergebenen Notizen für die Wiederprüfung erhalten. Nur ausgewählte Notizen wechseln auf „Übergeben“. Abbrechen oder ein gescheiterter Schreibvorgang erzeugt keine erfolgreiche Rückgabe (Q43, Q45).
- [ ] Das Ergebnis je erfolgreicher Rückgabe atomar zuordnen. Den Ticketstand und die gesonderte Auswahl für den Auftrag speichern. Bei Konflikt, Abbruch oder wiederholter Anfrage keine falsche oder doppelte Historie.
- [ ] Wo ein Commit nicht ausreicht, den geprüften offenen Patch samt Inhalt der neuen Dateien lokal sichern. Unvollständige Quellen explizit als fehlend kennzeichnen. Tests für zwei Fassungen, verschwundene Worktrees und spätere Chatantworten.

## Comments

- 2026-12-15 · Übergabe an den Autopilot nach Nutzerfreigabe. Die Blocker gelten bis zum Abschluss im Hauptordner.
- 2026-12-15 · 44dc4d155, c7bdc380a, 9d0611873 · gebaut in Welle 9, Prüfung am Ende.
