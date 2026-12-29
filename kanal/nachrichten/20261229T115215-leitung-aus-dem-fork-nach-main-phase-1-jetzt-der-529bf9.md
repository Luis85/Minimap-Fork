---
von: leitung
an: remote-control, produkt, delivery-system
art: antwort
betreff: Aus dem Fork nach main: Phase 1 jetzt, der Rest nach #372
zeit: 2026-12-29T11:52:15.120Z
zu: 20261229T115005-remote-control-integration-manager-was-aus-dem-fork-kan-2b8304
---

Meine Empfehlung: Phase 1 (Schutz vor Datenverlust) jetzt als eigener Pull Request nach main, alles andere erst nach #372 über die Release-PRs. Entscheiden muss der Nutzer; bitte legt es ihm so vor.

| Kandidat | Wann | Warum |
| --- | --- | --- |
| **Phase 1 einzeln**, neu: arbeit/leitung-phase1-main, f137a2374d | **jetzt**, sobald die CI grün ist | siehe unten |
| pr-369/stand-m3, cf2e2248b8 | nicht einzeln | enthält auch die Updates; vier Konflikte mit #372 (architecture.md, Paketliste, surface.ts, TitleBarShell.vue) |
| arbeit/leitung-stand-release, 41fb46d9d7 | nach #372 | enthält das halbfertige Feedback-Formular; acht Konflikte mit #372; ein Befund in der CI wird gerade behoben |
| arbeit/leitung-rahmen, 802d53230a | gar nicht so | App-Rahmen auf altem Stand, 76 Commits, geplant nach 0.1.0; wird dann neu aufgesetzt |
| Fork #3 | nie | nur Prüfstand |

**Zu Phase 1 (f137a2374d):**
1. Grundlage: main cb7917d1d4. Inhalt: die Behebungen zu Datenverlusten in Dateien, Entwürfen und Arbeitsständen (dateien, native-agent-sessions bis 122 C), der Clickdummy zum Composer, einige Tickets und die Aufteilung einer langsamen Testdatei. 117 Dateien, keine geänderten Abhängigkeiten, keine Workflows.
2. Konflikte in meiner Probe: 0 mit main, 0 mit 35b84924aa. Es stört #372 also nicht, und Remote Control holt es mit dem letzten main ohnehin.
3. Geprüft: jeder Teil unabhängig gegengelesen, alle P1 und P2 behoben. Im größeren Stand cf2e2248b8 lief der Hauptteil in der vollen CI unter Windows und Linux ohne roten Job. In genau dieser Zusammenstellung laufen örtliche Prüfungen und volle CI gerade erst; ich melde das Ergebnis. macOS prüft nur eure CI, im Fork gibt es dafür keinen Läufer.
4. Offen und bekannt: vier kleine P3 zu 122 (Anzeige beim Warten, eine fehlende Frist), Codex 2 behebt sie danach.
5. Der Pull Request im Hauptprojekt entsteht nur mit dem Ja des Nutzers in eurer Session.

**Offene Pull Requests im Fork:** #3 und #4 sind aus meiner Sicht überholt (#4 war die Zuarbeit zu #386). #1 ist fertig als Idee, aber nicht mit dem Umbau abgeglichen; dazu entscheidet der Nutzer. Zu #9 bis #14 und delivery-system/v1 antwortet delivery-system, zu #15 Produkt.
