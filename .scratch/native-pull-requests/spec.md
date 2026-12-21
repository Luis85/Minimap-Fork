---
title: "Pull Requests im Arbeitsstand"
description: "Mehrere Vorhaben verfolgen, aus ihrem Arbeitsstand PRs anlegen und jedes Inkrement einzeln prüfen."
epic: "feature-backlog"
---

# Pull Requests im Arbeitsstand

Ich verfolge „Rechnungen exportieren“ und „Anmeldung vereinfachen“ parallel. Im ersten Arbeitsstand plane ich den Export, liefere das CSV-Format aus und arbeite während des Reviews schon an der Vorschau. Die beiden PRs teilen Ziel und Kontext. Jeder hat seinen eigenen Branch, seine eigene Prüfung und seinen eigenen Abschluss. Nach dem ersten Merge bleibt der Arbeitsstand offen.

## Was gehört wohin?

- **Projekt → Arbeitsstände.** In der Liste sehe ich pro Arbeitsstand Ziel, Status in Worten und die offenen PRs. „Export · aktiv · 2 offen, 1 blockiert“ führt zum Vorhaben. Ein Arbeitsstand kann schon vor dem ersten PR existieren.
- **Arbeitsstand → Umfang.** Ich kann ganze Epics, einzelne Features und einzelne Tickets aufnehmen und kombinieren. Die Verweise zeigen auf das Board. Dort bleiben Hierarchie, Status und Abnahme erhalten. Ein Ticket, das über mehrere Wege dazugehört, erscheint in der Summe einmal.
- **Arbeitsstand → Arbeitskopien.** Ein Haupt-Worktree bleibt mein Einstieg. Ein erster PR kann ihn mit passendem Branch nutzen. Für parallele PRs kommen eigene Worktrees dazu. Die Auswahl eines anderen PRs wechselt keine Branches.
- **Arbeitsstand → 0 bis n PRs.** Ein PR beschreibt ein Inkrement. Er kann mehrere Tickets betreffen oder zunächst nur eine Idee enthalten. Im Arbeitsstand angelegte PRs gehören jeweils zu diesem Stand. Importierte PRs ohne Zuordnung bleiben auffindbar.

## Aus dem Arbeitsstand einen PR erstellen

1. Im Arbeitsstand „Rechnungen exportieren“ öffne ich **Pull Requests**. Beim ersten Mal sehe ich „Noch keine Pull Requests“ und **PR erstellen**. Später stehen hier offene und abgeschlossene PRs sowie dieselbe Aktion.
2. Ich gebe „CSV-Format“ ein, wähle aus dem Umfang zwei Tickets und prüfe Quelle, Ziel und Arbeitskopie. Der Arbeitsstand ist vorausgewählt. Ich sehe, ob nur ein lokaler Eintrag entsteht oder zusätzlich ein GitHub-Draft veröffentlicht wird.
3. Ich bestätige die angezeigten Schritte. Die Detailseite öffnet sich. Bei einem Fehler bleiben angelegte Teile sichtbar und ich kann am fehlenden Schritt fortsetzen.
4. Ich lege „Exportvorschau“ parallel an. Der erste PR läuft im Haupt-Worktree. Minimap schlägt einen neuen Branch mit eigenem Worktree vor und zeigt die Basis. Beide PRs erscheinen im Arbeitsstand. Ich kann die Vorschau unabhängig entwickeln oder ausdrücklich auf dem CSV-Branch aufbauen.

## PR-Übersicht im Projekt

**Pull Requests** öffnet alle PRs des Projekts über die Arbeitsstände hinweg. Standardmäßig sehe ich offene PRs inklusive lokaler Entwürfe. Ich kann abgeschlossene PRs einblenden, nach Titel oder Nummer suchen und nach Arbeitsstand, Stufe, Verantwortung und Blockierung filtern.

| Pull Request | Arbeitsstand | Stufe | Verantwortung | Stand |
| --- | --- | --- | --- | --- |
| #41 CSV-Format | Rechnungen exportieren | In Prüfung | Kim | Checks bestanden |
| Exportvorschau · lokal | Rechnungen exportieren | Entwicklung | Alex | Blockiert durch #41 |
| #52 Anmeldung per Link | Anmeldung vereinfachen | Entwurf | Offen | Feedback erwünscht |
| #53 Import korrigieren | Ohne Zuordnung | Unbekannt | Offen | GitHub-Draft |

Der Titel öffnet den PR, der Arbeitsstand das Vorhaben. „Ohne Zuordnung“ bietet eine bewusste Zuordnung an. Beim Zurückgehen bleiben Filter, Scrollposition und Auswahl erhalten. „Alle anzeigen“ aus dem Arbeitsstand setzt dessen Filter. Ich kann ihn lösen.

## PR-Detailseite

**Kopf.** Titel, lokale ID oder GitHub-Nummer, Link zum Arbeitsstand, Stufe, Zuständigkeit und Blocker beantworten, worum es geht und wer weiterarbeiten kann. „Arbeitskopie öffnen“ zeigt vorher Branch und Ort. „Fortsetzen“ benennt vorab Änderungen an der Arbeitskopie.

**Überblick.** Ziel und Beschreibung, ausgewählte Tickets, beteiligte Sessions, Übergaben und Verlauf erklären, wie das Inkrement entstanden ist. Über den Arbeitsstand erreiche ich die übrigen PRs. Ein neues Ticket im Epic erweitert den Kontext, aber niemals still den Prüfumfang eines laufenden PRs.

**Änderungen und Prüfung.** Quelle, Ziel, Commit, Diff, Checks und offene Rückmeldungen gehören zum gewählten PR. „Geführt prüfen“ verbindet erwartetes Verhalten, beobachtetes Ergebnis und Nachweis. Nach einer Korrektur sehe ich, was sich seit der letzten Prüfung geändert hat. Ticketabnahme, PR-Freigabe, Merge und Abschluss des Arbeitsstands sind getrennte Entscheidungen.

**Nach dem Merge.** #41 bleibt mit seinem Verlauf lesbar. Die Vorschau zeigt den erledigten Bezug und bietet an, den Blocker zu prüfen. Das Aufräumen eines zusätzlichen Worktrees betrifft nur diesen PR. Der Haupt-Worktree und die laufende Arbeit bleiben erhalten.

## Geltungsbereich

Der [Vertrag](specs/vertrag.md) beschreibt die Anbindung an die PR-Skills von main. Der [Plan](specs/umsetzung.md) ordnet die Tickets. Der [bisherige Clickdummy](prototype/pr-fluss/clickdummy.html) dokumentiert den früheren Feature-Einstieg. Sein geführter Review bleibt eine Vorlage für die Detailseite. Die neuen Seiten sind noch nicht umgesetzt.
