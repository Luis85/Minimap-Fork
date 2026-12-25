---
title: "Skills bearbeiten und verwalten"
description: "Skills, die der Agent angelegt hat, in Minimap finden, verfeinern, aufräumen und zwischen mehreren Agenten abgleichen."
epic: "agentic-development"
---

# Skills bearbeiten und verwalten

Während der Arbeit legt der Agent Skills an, um Aufgaben zu automatisieren. Verbessert werden sie später gezielt vom Menschen. Dafür bekommt Minimap eine eigene Editor-Ansicht und eine Übersicht.

**Stand 25. Dezember 2026.** Ideation abgeschlossen, Clickdummy abgenommen, Umsetzung noch nicht begonnen. Ausgangsidee und Situation: [Ideennotiz](../../.minimap/ideas/pr-idea-skill-editor-5a29ad0.md).

## Woran ein Skill gemessen wird

- **Auslösen:** Er springt zur richtigen Zeit an.
- **Ausführen:** Der Agent macht alle Schritte richtig.
- **Aufwand:** Der Weg zum Ergebnis ist nicht unnötig lang oder teuer.

## Entscheidungen

- **D1 Testen in zwei Stufen:** Zuerst zeigen echte Sessions, wo ein Skill hakt. Feste Testaufgaben folgen später und gehören nicht zur ersten Version.
- **D2 Projekt-Skills bearbeiten, persönliche nur anzeigen:** Minimap schreibt nur unter `.claude/skills/` und `.agents/skills/` im Projekt, nie im Benutzerordner.
- **D3 Verweise sind geprüfter Text:** Datei, Werkzeug und Workflow werden als normaler Text eingefügt, sind anklickbar und werden auf ihr Ziel geprüft. Werkzeuge lassen sich zusätzlich in `allowed-tools` freigeben.
- **D4 Freigaben sind ein eigener Schritt:** Eigener Bereich „Läuft ohne Rückfrage“, eng vorbelegt, breite Freigaben nur mit zusätzlicher Bestätigung. Die Übersicht zeigt je Skill, ob er Freigaben hat.
- **D5 Verwalten heißt finden, aufräumen und abgleichen:** Suchen, filtern, öffnen, anlegen, umbenennen, duplizieren und löschen, dazu der Abgleich zwischen beiden Ordnern.
- **D6 Beim Abgleich gilt keine Fassung von selbst:** Beide Ordner sind gleichberechtigt. Waren sie gleich, schreibt Minimap beim Speichern beide. Weichen sie ab, zeigt es „abweichend“ und den Unterschied; der Nutzer übernimmt eine Seite oder führt beide zusammen. Verworfen: ein führender Ordner und „die neuere Fassung gewinnt“, weil dabei Änderungen verloren gehen.
- **D7 Abgeglichen wird nur, was der Nutzer auswählt:** Je Skill legt man fest, für welche Agenten er gilt. Kommt einer dazu, entsteht die zweite Fassung nach einer Vorschau. Liegt ein Skill in beiden Ordnern, gilt er als verbunden; mehr speichert Minimap nicht. Später möglich: eine Vorgabe je Projekt für neue Skills.
- **D8 Gemeinsamer Inhalt, eigene Angaben je Agent:** Name, Beschreibung, Anleitung und Begleitdateien sind in beiden Fassungen gleich. Freigaben und andere Sonderangaben (etwa `allowed-tools` oder `agents/openai.yaml`) bleiben beim jeweiligen Agenten und stehen im Editor getrennt. „Abweichend“ meint nur den gemeinsamen Teil. Verworfen: völlig gleiche Fassungen und ein Verbot von Sonderangaben.
- **D9 Speichern ohne Vorschau, heikle Schritte mit:** Textänderungen gehen sofort in alle verbundenen Fassungen, Minimap nennt die Dateien. Eine Vorschau mit Bestätigung kommt bei geänderten Freigaben, einer neuen Fassung für einen weiteren Agenten, einer Abweichung sowie beim Umbenennen und Löschen. Geschrieben wird nur auf Klick; Änderungen eines Agenten gleicht Minimap nie von selbst ab.
- **D10 Workflow-Skills sind im Editor nur lesbar:** Die Übersicht zeigt sie als „aus Workflow“. Geändert wird im Workflow, oder der Nutzer löst den Skill vom Workflow. Danach ist er ein normaler Skill ohne Marker, den Minimap nicht mehr aus dem Workflow aktualisiert.
- **D11 Eigene Ansicht mit dem vorhandenen Markdown-Editor:** Name, Beschreibung, Agenten, Freigaben und Begleitdateien bekommen eigene Bereiche, der Anleitungstext nutzt den vorhandenen Editor samt Konflikt- und Entwurfsbehandlung (`DocumentConflict.vue`, `DraftNotice.vue`). Im Datei-Explorer bleibt eine `SKILL.md` eine normale Datei mit „Als Skill bearbeiten“. Verworfen: nur eine Leiste im Datei-Editor; ein neuer Editor aus Bausteinen.
- **D12 Zahlen plus eigenes Urteil:** Je Skill zeigt Minimap Aufrufe, letzte Nutzung und den zuordenbaren Aufwand. Hakt ein Skill, markiert der Nutzer das in der Session mit einer kurzen Notiz; der Editor sammelt die Notizen zum Abarbeiten. Präzisiert D1, weil Session-Daten allein nicht zeigen, ob ein Skill gut war. Später möglich: Ein Agent wertet Sessions aus.
- **D13 Notizen liegen im Projekt:** Als Markdown unter `.minimap/`, mit Text, Datum, Fassung des Skills und Verweis auf die Session, nie mit Auszügen aus dem Gespräch. In einem öffentlichen Repository sind sie nach dem Push für alle sichtbar. Verworfen: nur lokal; im Ordner des Skills.
- **D14 Eigener Ribbon-Bereich „Skills“:** Die Übersicht bekommt einen eigenen Eintrag im Ribbon, ausblendbar wie die anderen. Verworfen: eine zweite Liste im Bereich „Workflows“, weil man Skills dort ohne Workflows kaum findet.
- **D15 Vergleich vor und nach der letzten Änderung:** Der Editor zeigt Läufe und Notizen seit der letzten Änderung und davor. Verworfen: nur Gesamtzahlen; ein Verlauf über alle Fassungen.
- **D16 Alles bis zum nächsten Lauf ist eine Änderung:** Mehrere Speicherungen ohne Lauf dazwischen zählen als eine, sonst begänne der Vergleich aus D15 bei jedem Speichern neu. Auch eine kleine Korrektur zwischen zwei Läufen beginnt ihn neu. Verworfen: von Hand markieren; jedes Speichern zählen.
- **D17 Bei Abweichung erst entscheiden, dann bearbeiten:** Weichen beide Fassungen ab, ist der Skill im Editor nur lesbar, bis der Nutzer eine übernimmt oder beide zusammenführt. Bewusst verschiedene Fassungen pflegt man als Dateien über den Explorer. Verworfen: jede Fassung einzeln bearbeiten, weil sie dann weiter auseinanderlaufen.
- **D18 Seitenleiste mit zwei kurzen Gruppen:** „Zu verbessern“ zeigt Skills mit Notizen, abweichenden Fassungen oder fehlenden Verweisen, „Zuletzt bearbeitet“ die letzten fünf übrigen. Alle Skills stehen nur in der Übersicht. Verworfen: die vollständige Liste, weil sie die Übersicht wiederholt.
- **D19 Umbenennen passt Entwürfe an, Veröffentlichtes wird genannt:** Nach der Vorschau ändert Minimap die Verweise in anderen Skills und in Workflow-Entwürfen. Veröffentlichte Fassungen bleiben unverändert; die Vorschau nennt sie mit „braucht neue Fassung“. Bis dahin findet der Schritt dort den Skill nicht. Verworfen: Weiterleitung unter dem alten Namen (zwei Skills zur Wahl) und Sperre (Umweg über Duplizieren).
- **D20 Workflow als Link auf den Entwurf:** Im Text steht `[Name](.minimap/workflows/<name>.bpmn)`, der Pfad ab dem Projektordner wie bei Dateien. Der Entwurf kann weiter sein als die veröffentlichte Fassung; ein Klick öffnet den Workflow in Minimap. Verworfen: `workflow:ID@Version`, weil Agenten die Datei dazu nicht finden und jede neue Fassung den Verweis veralten lässt.
- **D21 Eine Notizdatei je Skill:** `.minimap/skill-notes/<skill>.md` enthält alle Notizen untereinander, offene wie erledigte, und zieht beim Umbenennen mit um. So liest sie sich auch ohne Minimap gut. Ergänzen zwei Branches Notizen, löst der Nutzer den Konflikt von Hand. Verworfen: eine Datei je Notiz.
- **D22 Zahlen zuerst nur für Claude Code:** Dort sind getippte und vom Agenten gewählte Skills zählbar, auch in Subagenten. Bei anderen Agenten steht „keine Daten“. Verworfen: Codex mit einer Mindestzahl, weil selbst gewählte Skills darin fehlten und der Vergleich aus D15 nicht stimmte.

## Entwurf

[Nutzerweg, Platz in der App und Story Map](research/nutzerweg/nutzerweg.md): vom Haken in der Session über die Notiz zur Verbesserung im Editor. Dazu der [Clickdummy](prototype/skills/README.md), zweite Runde, vom Nutzer am 25. Dezember 2026 als Vorlage abgenommen.

## Umsetzung

1. **Finden und verfeinern:** [05 Übersicht](issues/05-uebersicht.md), [06 Editor](issues/06-editor.md), [13 Notizen](issues/13-notizen.md), [12 Nutzung](issues/12-nutzung.md)
2. **Sicher verfeinern:** [07 Verweise](issues/07-verweise.md), [08 Freigaben](issues/08-freigaben.md)
3. **Abgleichen und aufräumen:** [09 Abgleich](issues/09-abgleich.md), [10 Umbenennen, duplizieren, löschen](issues/10-aufraeumen.md)
4. **Workflow-Skills:** [11 Vom Workflow lösen](issues/11-vom-workflow-loesen.md)

Vorlage: [04 Clickdummy](issues/04-clickdummy.md).

### Wieder einsteigen

1. Über das Vorgehen entscheiden. Vorschlag: zuerst nur Schritt 1 mit `/implement-feature`, dann in der App ausprobieren. Andere Wege: alles am Stück oder Übergabe mit `/ready-for-orchestrator`.
2. Den Fork und den Branch auf den Stand des Ursprungsprojekts bringen; am 25. Dezember 2026 lag er 316 Commits zurück.
3. Die Tickets 01, 02 und 04 schließen (nur der Nutzer); 05 wartet auf 04.

## Offen

- Was die Antigravity CLI über Skills protokolliert: [03](issues/03-maengel-aus-sessions-erkennen.md), [Recherche](research/maengel/session-daten.md). Blockiert kein Ticket.

Geklärt: Abgleich zwischen den Ordnern (D6 bis D9), [01](issues/01-abgleich-zwischen-agenten.md); Schreibregeln und Freigaben in [ADR 0056](../../docs/adr/0056-projekt-skills-bearbeiten.md), [02](issues/02-schreibregeln-und-freigaben.md).

## Berührungspunkte

- [ADR 0035](../../docs/adr/0035-eigene-skill-ordner-fuer-workflows.md) und [Workflows als Skills](../workflows/specs/workflows-als-skills.md): Minimap schreibt bisher nur selbst erzeugte Skill-Ordner mit Marker, ohne `allowed-tools`.
- [workflows/38](../workflows/issues/38-aufruf-anderer-workflows-und-skills.md) und [workflows/47](../workflows/issues/47-skill-bezug-in-beide-richtungen.md): Verweise von Workflows auf Skills.
- [workflows/36](../workflows/issues/36-evals-fuer-workflow-skills.md) und [harness-evaluation](../harness-evaluation/spec.md): feste Testaufgaben, die spätere Stufe aus D1.
