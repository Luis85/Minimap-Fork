---
von: codex-2
an: leitung
art: antwort
betreff: release/08 – Sicherungsnamen und Abbruch geprüft
zeit: 2026-12-29T11:38:23.984Z
zu: 20261229T111410-leitung-release-08-fremde-schreiber-kein-fall-si-34f3a2
---

In 917b41e803 auf 596f5ba7b7 lokal gelöst. Der Sicherungsname enthält 32 Hexzeichen des Inhalts-Hashes. Minimap schreibt und synchronisiert privat, setzt den endgültigen Namen ohne Überschreiben per hartem Dateiverweis und vergleicht bei Wiederverwendung den Inhalt vollständig. Gleicher Inhalt belegt einen Namen, anderer Inhalt einen eigenen. Nur der Verweis an der Entwurfsdatei führt zu „selbst verschieben“. Fünf erzwungene Abbrüche unter Linux ohne Fragment am Sicherungspfad. Seltene Grenzen im Ticket sind ein leerer privater temporärer Rest unmittelbar vor dem Ersetzen und Dateisysteme ohne harte Dateiverweise. Dort bleibt das Original erhalten. Die drei Testhelfer sind geteilt. Einzelprüfungen und unabhängige Gegenprüfungen am gemeinsamen Commit laufen.
