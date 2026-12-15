# Umsetzung in sieben Phasen

Der Nutzer hat den [Clickdummy](../prototype/auswahlseiten/README.md) am 15. Dezember 2026 abgenommen. Die Tickets sind Entwürfe zur Triage. Die Nummern 01–05 bleiben erhalten. Ticket 06 liegt fachlich vor 04. Die folgenden Abhängigkeiten bestimmen die Reihenfolge.

## 1. Fundament

Ein echter Claude-Aufruf erhält die ausgewählte Variante über den vollständigen lokalen Weg.

Für 02, 05, 07, 08 und 25 die [zusätzlichen Prüffälle für native Agenten-Sessions](native-sessions.md) beachten. Native Fragen, Interaktionsseiten und Freigaben haben getrennte Antwortwege.

- [01 · Interaktionen und Ereignisse modellieren](../issues/01-vertrag.md)
- [02 · Lokalen MCP-Server an Claude anbinden](../issues/02-mcp.md) nach 01
- [03 · Custom-Seite in einem eigenen Gast ausführen](../issues/03-vorschau.md) nach 01
- [04 · Erste Seite im vertrauenswürdigen App-Rahmen beantworten](../issues/04-session.md) nach 02, 03, 06
- [05 · Rückweg mit echtem Claude nachweisen](../issues/05-durchstich.md) nach 04
- [06 · Stand und Zustellauftrag lokal sichern](../issues/06-speicher.md) nach 01

## 2. Session-Integration

Mehrere offene Fragen überstehen Ansichtswechsel und Neustart.

- [07 · Session und zentrale Übersicht verbinden](../issues/07-eingang.md) nach 05
- [08 · Warteweisen und Zustellung wiederaufnehmen](../issues/08-zustellung.md) nach 05
- [09 · Fokusmodus und Fensterwechsel erhalten den Entwurf](../issues/09-fenster.md) nach 07, 08
- [10 · Rechte und Einstellungen je Umgebung verwalten](../issues/10-rechte.md) nach 05

## 3. Agent Experience

Eine Seite lässt sich per Daten, Komponenten oder eigenem Paket erstellen und prüfen.

- [11 · Quick und Compose mit lokalen Bausteinen rendern](../issues/11-bausteine.md) nach 07, 10
- [12 · Arbeitsbereich und Veröffentlichungsprüfung bereitstellen](../issues/12-pakete.md) nach 09, 10
- [13 · Standardvorlagen und Suchwerkzeuge liefern](../issues/13-katalog.md) nach 11, 12
- [14 · Agenten mit Dokumentation und Skill unterstützen](../issues/14-skill.md) nach 13

## 4. Interaktives Grilling

Zwei abhängige Runden enden mit einer vom Nutzer geprüften Änderung der Spezifikation.

- [15 · Fragerunden und Empfehlungen umsetzen](../issues/15-grilling.md) nach 14
- [16 · Grilling mit geprüfter Übernahme abschließen](../issues/16-protokoll.md) nach 15

## 5. Zusammenarbeit

Gezieltes Feedback erzeugt eine nachvollziehbare neue Fassung.

- [17 · Teilupdates und Versionshistorie verbinden](../issues/17-versionen.md) nach 16
- [18 · Kommunikationsleiste und Annotationen einbauen](../issues/18-feedback.md) nach 17

## 6. Plattformintegration

Ein freigegebener Stand erreicht Studio, Board und den richtigen Workflow-Zweig.

- [19 · Projektinhalte und Board verknüpfen](../issues/19-projekt.md) nach 18
- [20 · Austausch mit Design Studio ermöglichen](../issues/20-studio.md) nach 18
- [21 · Agent Inbox für explizite Übergaben nutzen](../issues/21-uebergabe.md) nach 19
- [22 · Entscheidungen in Workflow und Autopilot einbauen](../issues/22-workflow.md) nach 21

## 7. Erweiterungen

Wiederverwendung, Export und ein zweiter Provider sind separat abgenommen.

- [23 · Vorlagen, Favoriten und Werkzeuge verwalten](../issues/23-bibliothek.md) nach 20, 22
- [24 · Interaktionen sicher exportieren](../issues/24-export.md) nach 23
- [25 · Zweiten Provider mit demselben Vertrag anbinden](../issues/25-provider.md) nach 20, 22

## Gemeinsame Abnahme

Jede Phase berücksichtigt [Sicherheit](sicherheit.md), [Vertrag](vertrag.md), [Architektur](architektur.md) und [Bedienung](bedienung.md). UI in Deutsch und Englisch aus dem Katalog. Tastatur, Fokus, Statuswort und schmale Ansicht prüfen. Tests für Erfolgs- und Fehlerpfade einschließlich unberechtigter Zugriffe. Neue Adapter bekommen Fakes. Keine Nutzersession für Tests starten, fortsetzen oder beschreiben.

Vor Review die Repository-Regeln anwenden, insbesondere npm run check und npm run quality:change, passende E2E-Prüfung und Live-Prüfung bei UI-Änderungen. Abnahme nur für nachgewiesene Kriterien. Fehler und Prüflücken unter Comments festhalten.
