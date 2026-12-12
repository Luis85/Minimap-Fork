---
stage: build
---

# 197: Im Tastaturtest auf den geladenen Workspace-Umschalter warten

**What to build:** Der Test in EnvironmentView.drawer.test.ts scheitert unter Last bei der Suche nach dem Eingabefeld.

**Type:** bug

**Status:** ready-for-agent

## Was passiert

Nach dem Tastaturbefehl ist das Suchfeld noch nicht vorhanden. Schon bei PR 35 war der Fall sporadisch rot. Im ersten Schnelllauf der neuen Welle schlug er erneut fehl.

## Entscheidungen

1. Im Test die asynchrone Komponente deterministisch laden. Die Anwendung lädt sie weiter erst bei Bedarf.
2. Keine höhere Frist und keine schwächere Prüfung.

## Abnahmekriterien

- [ ] Der Test prüft weiterhin Ziel, Fokus, Vorrang des Kürzels und Rückkehr nach Escape.
- [ ] Mehrere Wiederholungen und die integrierte Prüfung bestehen.

## Comments

- 2026-12-12, lokal `artifacts/waves/fast1a.log`. Test „öffnet den Workspace-Umschalter aus einem Feld vor dessen Tastaturbehandlung“.

- 2026-12-12, Gebaut in Welle 4, Prüfung am Ende. `2f66c8bee`. Vorher scheiterte die Suche nach dem Eingabefeld. Nach dem Warten auf den echten dynamischen Import und Vue bestanden alle 13 Tests in drei unabhängigen Läufen. Der Tastaturfall dauerte dabei 2.550, 800 und 742 ms. Der erste integrierte Schnelllauf wurde nach weiteren Zusammenführungen mit laufendem Vitest beendet. Die betroffenen sechs Dateien bestanden auf einheitlichem Stand mit 69 Tests und einer Windows-Ausnahme für Dateiverweise.
