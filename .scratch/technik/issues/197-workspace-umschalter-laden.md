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
