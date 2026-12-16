# Umsetzung in sieben Phasen

Der Nutzer hat die erste Fassung des [Clickdummys](../prototype/auswahlseiten/README.md) am 15. Dezember 2026 abgenommen. Die Erweiterung vom 16. Dezember ergänzt [geführte Entscheidungen, Quiz und Berichte](fuehrung.md). Die [Übergabe](uebergabe.md) hält Zuständigkeiten und Prüfschritte fest. Die Nummern 01–05 bleiben erhalten. Ticket 06 liegt fachlich vor 04. Die folgenden Abhängigkeiten bestimmen die Reihenfolge.

## 1. Fundament

Ein echter Claude-Aufruf erhält die ausgewählte Variante über den vollständigen lokalen Weg.

Für 02, 05, 07, 08 und 25 die [zusätzlichen Prüffälle für native Agenten-Sessions](native-sessions.md) beachten. Native Fragen, Interaktionsseiten und Freigaben haben getrennte Antwortwege.

- [01 · Interaktionen und Ereignisse modellieren](../issues/01-vertrag.md)
- [02 · Lokalen MCP-Server an Claude anbinden](../issues/02-mcp.md) nach 01
- [03 · Custom-Seite in einem eigenen Gast ausführen](../issues/03-vorschau.md) nach 01
- [06 · Stand und Zustellauftrag lokal sichern](../issues/06-speicher.md) nach 01
- [04 · Erste Seite im vertrauenswürdigen App-Rahmen beantworten](../issues/04-session.md) nach 02, 03, 06
- [40 · Transport und Antwort mit zwei Fakes prüfen](../issues/40-mcp-e2e.md) nach 04
- [05 · Rückweg mit echtem Claude nachweisen](../issues/05-durchstich.md) nach 40
- [26 · Fragepfade und lokale Entwürfe berechnen](../issues/26-fragenpfade.md) nach 01, 06

## 2. Session-Integration

Mehrere offene Fragen überstehen Ansichtswechsel und Neustart. Die native Integration verwendet vorhandenen Verlauf, Composer und Freigabewege. [Ergänzende Tickets im Bereich Native Agenten-Sessions](chatverlauf.md#zuordnung-der-umsetzung) erfassen die Erweiterung der gemeinsam genutzten Komponenten.

- [07 · Session und zentrale Übersicht verbinden](../issues/07-eingang.md) nach 05
- [08 · Warteweisen und Zustellung wiederaufnehmen](../issues/08-zustellung.md) nach 05
- [09 · Fokusmodus und Fensterwechsel erhalten den Entwurf](../issues/09-fenster.md) nach 07, 08
- [10 · Rechte und Einstellungen je Umgebung verwalten](../issues/10-rechte.md) nach 05
- [34 · Terminal-Link an die richtige Entscheidung binden](../issues/34-terminal-link.md) nach 07
- [35 · Freigegebene Netzaufrufe vermitteln](../issues/35-netz.md) nach 10

## 3. Agent Experience

Eine Seite lässt sich per Daten, Komponenten oder eigenem Paket erstellen und prüfen.

- [11 · Quick und Compose mit lokalen Bausteinen rendern](../issues/11-bausteine.md) nach 07, 10
- [36 · Vergleich und Diff bedienbar machen](../issues/36-vergleich.md) nach 11
- [37 · Daten, Quellen und Diagramme darstellen](../issues/37-daten.md) nach 11
- [27 · Quizaufgaben und Bewertung modellieren](../issues/27-quiz-regeln.md) nach 26
- [12 · Arbeitsbereich und Veröffentlichungsprüfung bereitstellen](../issues/12-pakete.md) nach 09, 10, 26, 27
- [13 · Standardvorlagen und Suchwerkzeuge liefern](../issues/13-katalog.md) nach 11, 12, 36, 37
- [14 · Agenten mit Dokumentation und Skill unterstützen](../issues/14-skill.md) nach 13

### Ergänzung zu Phase 3 · Alltag und MCP

[Agenten-Kurzformat](mcp/README.md). Die folgenden Ergänzungen werden separat triagiert. Der ursprüngliche Übergabestand bleibt erhalten.

- [42 · MCP-Kurzformat und Rückweg umsetzen](../issues/42-mcp-kurzformat.md) nach 01, 02
- [43 · Tagesplanung und Auftragsrahmen bereitstellen](../issues/43-planung.md) nach 11, 42
- [44 · Matrix und Sammelreview bereitstellen](../issues/44-matrix-review.md) nach 37, 42
- [45 · Quellen, Fehler und Übergabe strukturiert erfassen](../issues/45-arbeitskontext.md) nach 11, 42
- [46 · Komponenten über MCP auffindbar machen](../issues/46-mcp-beispiele.md) nach 13, 43, 44, 45

## 4. Geführtes Grilling, Quiz und Bericht

Eine geführte Entscheidung endet mit einer geprüften Änderung der Spezifikation. Quiz und Bericht werden separat geprüft. Der Basiskatalog enthält Beispiele für beide Zwecke, bevor die vollständigen Abläufe in Phase 4 umgesetzt werden.

- [15 · Fragerunden und Empfehlungen umsetzen](../issues/15-grilling.md) nach 14, 26
- [16 · Grilling mit geprüfter Übernahme abschließen](../issues/16-protokoll.md) nach 15
- [28 · Lernmodus und Selbsttest anbieten](../issues/28-quiz-ablauf.md) nach 13, 27
- [29 · Quizversuche kontrolliert teilen](../issues/29-quiz-freigabe.md) nach 28, 10
- [30 · Befunde und Belege im Bericht erkunden](../issues/30-bericht.md) nach 13, 26
- [33 · Leselast und Entscheidungsqualität vergleichen](../issues/33-produktprobe.md) nach 16, 29, 30

## 5. Zusammenarbeit

Gezieltes Feedback erzeugt eine nachvollziehbare neue Fassung.

- [17 · Teilupdates und Versionshistorie verbinden](../issues/17-versionen.md) nach 16
- [18 · Kommunikationsleiste und Annotationen einbauen](../issues/18-feedback.md) nach 17, native-agent-sessions/47

## 6. Plattformintegration

Ein freigegebener Stand erreicht Studio, Board und den richtigen Workflow-Zweig.

- [19 · Projektinhalte und Board verknüpfen](../issues/19-projekt.md) nach 18
- [20 · Austausch mit Design Studio ermöglichen](../issues/20-studio.md) nach 18
- [21 · Agent Inbox für explizite Übergaben nutzen](../issues/21-uebergabe.md) nach 19
- [22 · Entscheidungen in Workflow und Autopilot einbauen](../issues/22-workflow.md) nach 21
- [38 · Geprüfte Dokumentänderungen übernehmen](../issues/38-uebernahme.md) nach 19
- [31 · Prüfstände vergleichen und Folgeauftrag vorbereiten](../issues/31-bericht-vergleich.md) nach 30, 38

## 7. Erweiterungen

Wiederverwendung, Export und ein zweiter Provider sind separat abgenommen.

- [23 · Vorlagen, Favoriten und Werkzeuge verwalten](../issues/23-bibliothek.md) nach 20, 22
- [24 · Interaktionen sicher exportieren](../issues/24-export.md) nach 23, 29, 31
- [41 · Codex-Adapter gegen einen simulierten Provider prüfen](../issues/41-codex-adapter.md) nach 20, 22
- [25 · Zweiten Provider mit demselben Vertrag anbinden](../issues/25-provider.md) nach 41
- [39 · Weitere Quizaufgaben zugänglich machen](../issues/39-quiz-typen.md) nach 28
- [32 · Fragenpool und adaptive Übungen ergänzen](../issues/32-quiz-pool.md) nach 29, 39

## Gemeinsame Abnahme

Jede Phase berücksichtigt [Sicherheit](sicherheit.md), [Vertrag](vertrag.md), [Architektur](architektur.md) und [Bedienung](bedienung.md). UI in Deutsch und Englisch aus dem Katalog. Tastatur, Fokus, Statuswort und schmale Ansicht prüfen. Tests für Erfolgs- und Fehlerpfade einschließlich unberechtigter Zugriffe. Neue Adapter bekommen Fakes. Keine Nutzersession für Tests starten, fortsetzen oder beschreiben.

Vor Review die Repository-Regeln anwenden, insbesondere npm run check und npm run quality:change, passende E2E-Prüfung und Live-Prüfung bei UI-Änderungen. Abnahme nur für nachgewiesene Kriterien. Fehler und Prüflücken unter Comments festhalten.
