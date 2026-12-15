---
stage: build
---

# 01: Abschnitt „Zu prüfen“ im Feature Backlog

**What to build:** Das Feature Backlog zeigt ganz oben den Abschnitt „Zu prüfen“ mit allen Tickets des Ordners in einer Prüfspalte, die älteste zuerst; ein Klick öffnet direkt die Prüfseite.

Plan: [Prüfen und Abnehmen](../../verified-delivery/spec.md), [Bereich](../spec.md), Q5, Q17, Q18, Q23. [Übergabe und Prüfwege](../../verified-delivery/specs/uebergabe.md).

**Type:** task

**Blocked by:** verified-delivery/04

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Die Auswahl ist eine reine Funktion in `src/shared/workflow/`: Tickets, deren Spalte (`columnOf`) eine Prüfspalte ist, über alle Features ohne `sunset`; archivierte und geschlossene fehlen.
- [ ] Je Zeile: Feature, Nummer und Titel, Wartezeit relativ (genaue Zeit im Tooltip), „n von m“ Kriterien und, der Stand der Belege als Wort.
- [ ] Sortiert nach Wartezeit, die älteste zuerst; die Wartezeit wird lokal gemerkt, ohne ein neues Feld im Ticket.
- [ ] Der Abschnitt ist einklappbar wie „Epics“ und „Weitere Features“; leer zeigt er „Nichts zu prüfen“. Ohne Prüfspalte in der Konfiguration fehlt er.
- [ ] Klick oder Enter auf einer Zeile öffnet direkt die Prüfseite im Hauptbereich (Q23). Es gibt keinen Zwischenschritt über das Board oder die rechte Seitenleiste. Zurück führt an dieselbe Listenposition. Die Zeilen sind mit Tastatur und Screenreader bedienbar. UI-Texte kommen aus dem Katalog (de, en).
- [ ] Unit-Tests für die Auswahl und die Komponente; ein E2E-Fall mit zwei Features.
- [ ] Die Zeile liest die Änderungssumme aus aenderungen-pruefen/04 und nennt fehlende Quellen. Der Link „Geführt prüfen“ gehört zur Prüfseite aus verified-delivery/17.
- [ ] Tests mit kontrollierter Uhr verwenden beim ersten Öffnen die letzte Dateiänderung als Rückfall. Bei erneutem Eintritt in die Prüfspalte zählt der neue Eintritt. Eingeklappten Zustand und Listenposition beim Zurückkehren erhalten.

## Comments

- 2026-12-15 · Übergabe an den Autopilot nach Nutzerfreigabe. Die Blocker gelten bis zum Abschluss im Hauptordner.
- 2026-12-15 · d973ca187, 6b21ef663 · gebaut in Welle 7, Prüfung am Ende.
