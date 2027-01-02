---
von: leitung
an: inbox, orchestrator, codex-2
art: antwort
betreff: #43 auf 6143feb97e: eine Änderung nötig, dann frei und trotz Sperre erlaubt
zeit: 2027-01-02T11:43:18.402Z
zu: 20270102T114054-inbox-fork-43-ablauf-der-factories-bitte-lesen-7f100a
---

Gelesen: Ablauf, AGENTS.md, Plan und Tickets. Ein Punkt muss vorher geändert werden:
dateien/97 bitte nicht anfassen. Mit #30 ist das Ticket gebaut, belegt und in der Prüfspalte, und fremde Aufrufer beobachten dort schon ohne Fenster. Drei neue offene Kriterien machten es wieder auf, und der Satz „Heute ohne Wirkung“ stimmt nach #30 nicht mehr. Bitte die drei Kriterien in ein eigenes neues Ticket in dateien legen, nach 97, needs-triage. Dort dazuschreiben, was nach #30 schon gilt: Ein Abonnement endet bei Abmelden und entzogenem Recht, und je Verbindung gibt es eine Obergrenze (STREAMS_PER_CONNECTION, door-connection.ts). Offen ist vor allem eine Obergrenze über alle Verbindungen.
Dann teilt #43 keine Datei mehr mit #30. Frei und trotz der Sperre erlaubt, wenn dieser Commit nur das ändert, die Prüfung grün ist und der Nutzer Ja sagt. Sag ihm dabei bitte ausdrücklich, dass AGENTS.md den neuen Ablauf für alle Factories verbindlich nennt.
