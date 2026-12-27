# Minimap Agenten: Epic-Plan

Stand 27.12.2026 · Epic `minimap-agenten` · Entwurf, D1 und D2 stehen, der Schnitt ist ein Vorschlag

## Problem

Die Agenten-Themen liegen mit Research und Personas in einem Bereich, der zum Studio gehört. Elf weitere Tickets gibt es nur in zwei offenen PRs, fünf in einem dritten. Wer Agenten weiterentwickelt, sieht weder den ganzen Umfang noch, was schon entschieden oder gebaut ist.

## Ziel

Das Epic wird hier vollständig entworfen und spezifiziert und danach in kleine Child-PRs geschnitten. Dieser PR enthält nur Dokumentation und Tickets, keinen Produktcode.

Annahme zum Ergebnis: Eine Person legt einen eigenen Agenten im Projekt an, aktiviert ihn auf ihrem Rechner und gibt ihm einen Auftrag. Sie sieht jederzeit, was er tut und warum, und kann ihn stoppen.

## Entscheidungen

- **D1 · 27.12.2026, Nutzer:** Die Agenten-Themen verlassen das Epic Minimap Studio ([#394](https://github.com/MichaelKayos/Minimap/pull/394), dort E3) und bekommen ein eigenes Epic mit eigenem Draft-PR und eigener Session. Research und Personas bleiben im Studio.
- **D2 · 27.12.2026, Nutzer:** Tickets ziehen erst um, wenn [#369](https://github.com/MichaelKayos/Minimap/pull/369) und [#372](https://github.com/MichaelKayos/Minimap/pull/372) gemergt sind. Bis dahin wird keines verschoben, umnummeriert oder geändert.

Fachlich gelten weiter M1 bis M11 mit Nachtrag in [Minimap-Agenten](../../agents-actors-and-personas/specs/minimap-agenten.md) und G1 bis G27 in [Agents, Actors, and Personas](../../agents-actors-and-personas/spec.md).

## Bestand

Alle Nummern in diesem Abschnitt und im Schnitt gehören zu `agents-actors-and-personas`.

| Herkunft | Tickets | Erledigt | Nicht erledigt |
| --- | --- | --- | --- |
| `main`: 39–49, 53–60, 63, 68–71 | 24 | 0 | 24 |
| Nur #369 und #372: 74–84 | 11 | 2 (74, 80) | 9 |
| **Summe heute** | **35** | **2** | **33** |
| **Summe nach dem Merge von #369 und #372** | **35** | **4** (dazu 69, 70) | **31** |

- **Gebaut, nicht abgenommen:** 71, der mitgelieferte Agent, ist in #369 gebaut. Vier von sieben Kriterien sind dort abgehakt. Es fehlen die Aktivierung (77), die Prüfung in der laufenden App und ein Beleg zu den Texten.
- **Entschieden, aber noch offen:** 49 fragt nach Behavior Tree oder GOAP. M2 hat das zugunsten des Behavior Trees entschieden, der Spike 70 ist auf #369 erledigt.
- **Entwurfsfragen:** 20 der 24 Tickets aus `main` stehen auf `needs-info`, darunter das schon beantwortete 49.

## Arbeit in anderen PRs

| PR | Bezug | Vorschlag |
| --- | --- | --- |
| [#369](https://github.com/MichaelKayos/Minimap/pull/369) Zielarchitektur | Führt 74–84, ändert 69–71, baut 71 | Zuerst mergen. Maßgeblich für 71, 78, 79 und 84. |
| [#372](https://github.com/MichaelKayos/Minimap/pull/372) Idee bis Backlog | Führt dieselben Tickets in älterer Fassung | Beim Zusammenführen für 71, 78, 79 und 84 die Fassung aus #369 behalten. |
| [#279](https://github.com/MichaelKayos/Minimap/pull/279) Agenten nach außen | Fünf Tickets 69–73, Spec und ADR 0041 | Ins Epic übernehmen und dabei neu nummerieren. |
| [#285](https://github.com/MichaelKayos/Minimap/pull/285) Routinen | Ergänzt 60: Aufgaben mit einem Agenten als Zuständigem liegen in `routinen/06` | Eigenständig lassen, in C5 abgleichen. |
| [#110](https://github.com/MichaelKayos/Minimap/pull/110) Composer | Verschiebt 57 nach `composer/03`, ändert 54 | Eigenständig lassen. Wird er gemergt, entfällt 57 in C9. |
| [#383](https://github.com/MichaelKayos/Minimap/pull/383) Watcher | Startet Sessions bei Ereignissen | Eigenständig lassen, in C5 abgleichen. |
| [#388](https://github.com/MichaelKayos/Minimap/pull/388) Inbox über Git | Ändert den Bereich `agent-inbox` | Eigenständig lassen. |

Zwei Zusammenstöße sind zu lösen:

- **#279 gegen `main`:** Die Nummern 69–71 bezeichnen in #279 andere Tickets als in `main`. ADR 0041 ist in `main` ebenfalls schon vergeben.
- **#372 gegen #369:** In #372 warten 79 und 84 auf `agent-inbox/60`. In `main` ist das ein Ticket zu Gemini. Gemeint ist `agent-inbox/68`, wie in #369.

## Angrenzende Bereiche

Gezählt auf `main`. Umgehängt ist nichts.

| Bereich | Tickets | In Prüfung | Erledigt | Verworfen | Offen | Vorschlag |
| --- | --- | --- | --- | --- | --- | --- |
| [Agent Inbox](../../agent-inbox/spec.md) | 62 | 39 | 14 | 0 | 9 | Ins Epic: Agents und Inbox sind ein gemeinsamer Bereich (G2). |
| [Agent Harness](../../agent-harness/spec.md) | 8 | 0 | 6 | 1 | 1 | Ins Epic: Runtime und Harness sind ein Modul mit zwei Ebenen (Nachtrag zu M1). |
| [Werkzeuge von Agenten](../../agentenwerkzeuge/spec.md) | 4 | 0 | 1 | 2 | 1 | Ins Epic: Agenten bauen die Werkzeuge selbst. |
| [Agenten sehen und steuern Minimap](../../agenten-zugriff/spec.md) | 37 | 22 | 0 | 1 | 14 | Bleibt in Integrations: Das Tor gilt für alle Aufrufer. |
| [Autopilot: Abholen und Starten](../../always-on-agents/spec.md) | 23 | 18 | 0 | 0 | 5 | Bleibt in Autopilot: Er wird in diesem Umbau kein mitgelieferter Agent (80 auf #369). |

#369 bringt in allen fünf Bereichen weitere Tickets mit. Die Zeile `epic:` ändert sich deshalb frühestens nach seinem Merge.

## Vorschlag für die Child-PRs

Jedes der 35 Tickets steht genau einmal in der Tabelle, auch die vier, die mit #369 erledigt sind.

| Schnitt | Inhalt | Tickets | Wartet auf |
| --- | --- | --- | --- |
| C1 · Grundlagen abschließen | Erledigte Entscheidungen übernehmen, 49 schließen. Kein Bau. | 49, 69, 70, 74, 80 | Merge von #369 und #372 |
| C2 · Eigene Agenten im Projekt | Agenten lesen, erkennen und auf diesem Rechner aktivieren, den mitgelieferten Agenten abnehmen | 71, 75, 76, 77 | C1, `workflow-board/68`, `agenten-zugriff/22`, `44`, `45` |
| C3 · Läufe über den Harness | Gedanken und Sub-Sessions im Session-Register, Wiederanlauf | 56, 78, 83 | C2, `agent-harness/11`, `agenten-zugriff/39`, `42` |
| C4 · Backlog eines Agenten | Aufträge klären und in einer Reihenfolge zeigen | 59, 79 | `workflow-board/69`, `71`, `agent-inbox/68` |
| C5 · Selbstständig arbeiten | Grenzen bei Abwesenheit, Zeitpläne, Agent auf Autopilot | 48, 60, 81 | C3, C4, `sessions/74` |
| C6 · Agenten untereinander | Konsultation einmal erlauben, Experten hinzuziehen, direkter Faden | 45, 55, 84 | C3, `agent-inbox/68` |
| C7 · Agenten in Workflows | Ein Schritt nennt einen Agenten | 82 | C3, `workflow-board/73`, `85`, `90` |
| C8 · Identität und Teams | Akteur, Rolle, Profil und Konto trennen, Zugehörigkeit zeigen | 39, 40, 68 | Entscheidung zu 68 |
| C9 · Agents und Inbox | Gemeinsamer Bereich und Profilchat | 54, 57 | Abgleich mit #110 |
| C10 · Agent gestalten | Editor, Vorlagen und Gedächtnis | 43, 47, 58 | C2 |
| C11 · Mitwirken im Studio | Perspektivwechsel, simulierte Systeme, Whiteboard, Abnahme, Listen im Studio | 41, 42, 44, 46, 53, 63 | Offene Frage 1 |

Kommt #279 dazu, entsteht daraus C12 „Agenten nach außen“ mit seinen fünf Tickets nach C2.

**Reihenfolge:** C1, C2, C3, danach C4 und C5. C8 lässt sich vor C2 klären, falls die Kennung des Agenten mehr braucht als die `id` aus dem Profil. C5, C8 und C10 enthalten noch Entwurfsfragen und werden vor dem Bau gegrillt.

## Umzug der Tickets

Nach dem Merge von #369 und #372, in einem eigenen Schritt:

1. Tickets nach `.scratch/minimap-agenten/issues/` verschieben, neu ab `01` nummerieren und die alte Nummer als Zeile `**Früher:**` festhalten.
2. Verweise in `Blocked by`, Plänen, Records und Code-Kommentaren nachziehen.
3. Die vier Entwürfe aufteilen: Was nur Research und Personas betrifft, bleibt im bisherigen Bereich.

Neue Agenten-Tickets entstehen schon jetzt in `minimap-agenten` und nicht mehr im alten Bereich. So stößt keine Nummer mit #279, #369 oder #372 zusammen.

## Offene Fragen

1. Gehört C11 zurück ins Studio? Empfehlung: ja. Alle sechs Tickets beschreiben die Arbeit im Studio oder am Whiteboard, nicht den Agenten selbst.
2. Übernimmt das Epic #279? Empfehlung: ja, mit neuen Nummern in diesem Bereich und einer neuen ADR-Nummer.
3. Kommen Agent Inbox, Agent Harness und Werkzeuge von Agenten ins Epic? Empfehlung: ja, nach dem Merge von #369.
4. Wann beginnt der Bau? Laut [Roadmap](../../../docs/ueberblick/roadmap.md) beginnt Neues bei den Agenten erst, wenn Minimap rund ist. Das Epic steht dort noch nicht.
5. Ist 56 mit der eigenen Laufzeit in #369 überholt?

## Gates

| Gate | Datum | Urteil | Wer | Beleg |
| --- | --- | --- | --- | --- |
| G1 | 2026-12-27 | offen | Claude | Bestand und Schnittvorschlag erfasst, fachliche Entscheidung steht aus. |
