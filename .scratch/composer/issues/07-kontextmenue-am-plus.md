# 07: Kontextmenü am Plus mit Projektsuche und Schnellaktionen

**What to build:** Das Plus öffnet an jedem Ort dasselbe Menü: Projektsuche, Schnellaktionen zur Lage und alles, was mitgehen kann.

**Type:** task

**Blocked by:** 06

**Status:** needs-triage

Plan: [Ein Composer, ein Verlauf](../specs/ein-composer.md)

Die Suche nutzt die vorhandenen Quellen des Bereichs [Suche](../../suche/spec.md). Am Handy ersetzt das Menü `AttachMenu.vue` und `MentionSheet.vue`.

## Abnahmekriterien

- [ ] Die Suche findet Tickets, Dateien, Dokumente, Chats, Pull Requests und Arbeitsstände. Mehrere Treffer lassen sich nacheinander wählen und einzeln entfernen.
  - Prüfung: critical · Komponententest
- [ ] Die Schnellaktionen richten sich nach dem Umfeld und füllen nur das Feld, auch die heutigen in der rechten Seitenleiste, die noch sofort senden. Vorhandener Text bleibt.
  - Prüfung: critical · Komponententest
- [ ] Gewähltes erreicht den Agenten strukturiert. Der Hauptprozess prüft Zugriff und Grenzen wie in 02.
  - Prüfung: critical · Test mit Transport-Fake
- [ ] Alle Zeilen gehen mit Pfeilen, Enter und Esc; Vorleser hören Name und Stand.
  - Prüfung: standard · Komponententest

## Comments
