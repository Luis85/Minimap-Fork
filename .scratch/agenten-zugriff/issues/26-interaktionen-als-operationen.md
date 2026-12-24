# 26: Interaktionsseiten als Operationen der Erweiterung `interactions`

**What to build:** Die Werkzeuge von `minimap-interactions` werden Operationen, die die Kern-Erweiterung `interactions` zum Katalog beiträgt, mit Handlern über den vorhandenen Controller; sie laufen über den Server `minimap`, die lokale Tür und das Tor ([ADR 0047](../../../docs/adr/0047-ein-server-minimap-fuer-agenten-api-und-interaktionen.md)).

**Type:** task

**Blocked by:** 23, 24, 25, 30

**Status:** ready-for-agent

Offene Fragen 2 (Namen) und 3 (Stufe, fremde Clients) der ADR vor dem Bau klären. `minimap-interactions` läuft bis 28 daneben weiter.

## Abnahmekriterien

- [ ] Jedes der dreizehn Werkzeuge aus `INTERACTION_TOOLS` hat eine Operation mit Ein- und Ausgabe als Valibot-Schema (aus `interactionInputSchemas`), geschlossenen Gründen (aus `src/shared/interactions/reasons.ts`), Stufe und Wirkung; Namen nach der Entscheidung zu Frage 2; `AGENT_API_VERSION` steigt in der Nebennummer.
  - Prüfung: standard · Unit-Test: Katalog nennt alle, Schemas gleich den heutigen Eingaben · manual
- [ ] Aufrufer und Besitz: Eine Operation kennt Session und Umgebung aus dem Aufrufer des Tors; Fragen gehören weiter ihrer Session, auch gespeicherte mit dem Besitzer `claude:<Session>` oder `codex:<Session>`.
  - Prüfung: review · Test mit gespeicherter Frage aus der alten Form, Wiederherstellung nach Neustart · manual
- [ ] Wartende Operation (heute `wait_for_response`, bis 30 s) über die Tür: Abbruch durch den Client, durch das Ende des Laufs und durch Ausschalten der Erweiterung; andere Aufrufe derselben Session warten nicht.
  - Prüfung: standard · Test über `memoryAgentDoor` mit zwei Aufrufen und Abbruch · manual
- [ ] Die Anweisung des Servers `minimap` nennt den Skill `minimap-interactions` nur, wenn er eingeschaltet und die Erweiterung für den Ordner an ist (heute `MINIMAP_INTERACTIONS_SKILL`); `get_docs` und Beispiele nennen die neuen Namen.
  - Prüfung: standard · Test der Anweisung je Schalter · manual
- [ ] Antwort und Gründe in der Hülle der Agenten-API (`{ apiVersion, ok, result | reason, detail? }`, 30): Eine Ablehnung nennt wie heute Feld, Regel und Prüfbericht; `reply-too-large` greift bei großen Antworten wie bei anderen Operationen.
  - Prüfung: standard · Test der Hülle je Operation · manual

## Comments

2026-12-23: Aus der Architekturprüfung: Die Hülle ohne Einzelheit hätte `path`, `rule` und `check` von `minimap-interactions` verloren; Kriterium 5 und Blocker um 30 ergänzt.
