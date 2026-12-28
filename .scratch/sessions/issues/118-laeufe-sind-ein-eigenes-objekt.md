# 118: Läufe sind ein eigenes Objekt

**What to build:** Ein Lauf ohne Gespräch (Commit-Vorschlag, unabhängige Prüfung, Gedanke, Antwort ohne Schreibrecht) steht nicht mehr als Session im Register, sondern als Lauf. Eine Session kennt ihre Läufe.

**Type:** task

**Blocked by:** 99

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5, [Paket 20](../../architecture/pakete/20-session-kern-zielbild.md) Schritt 6 · Entscheidungen 368, 381

**Anforderungen:** A6, A9, A25

`singleRun` (`src/main/sessions/single-run.ts`) legt für jeden Einzellauf einen Eintrag mit `origin.singleTurn` an, und jede Liste muss ihn herausfiltern (`visible` in `src/main/agent-api/sessions/handlers.ts`). An den Einträgen hängt ein Schutz: `turnOwners` und `runningElsewhere` (`session-owners.ts`) sagen, ob der Lauf eines anderen Prozesses noch lebt. Läufe führt der Harness (E381).

Alte Einzelläufe ziehen nicht um; es sind höchstens 100.

## Abnahmekriterien

- [ ] Ein Lauf hat Kennung, Quelle, Anbieter, Konto, Ordner, Zustand, Ergebniswort und wahlweise eine Session. Er liegt getrennt von den Sessions; `origin.singleTurn` schreibt niemand mehr.
  - Prüfung: critical · Test je Quelle; Suche nach `singleTurn` · manual
- [ ] Der Schutz geht mit: Nach einem Neustart gilt ein Lauf erst als beendet, wenn sein Prozess belegt beendet ist, sonst als „unklar“. Zwei Prozesse mit demselben Profil beenden sich nichts gegenseitig.
  - Prüfung: critical · Tests aus `session-owners` auf den Läufen; Test mit fremder und eigener Prozessnummer · manual
- [ ] Beenden der App und `minimap stop` nennen einen laufenden Lauf wie vorher und warten auf ihn oder brechen ihn ab.
  - Prüfung: critical · Tests unter `tests/unit/main/quit/` und des Kerns ohne Fenster · manual
- [ ] Keine Liste filtert mehr Einzelläufe heraus. Fenster, Handy, `sessions.*` und die Kosten zeigen dasselbe wie vorher.
  - Prüfung: standard · Vergleich der Antworten; Test der Kosten · manual
- [ ] Alte Zeilen mit `singleTurn` erscheinen nirgends und fallen nach ihrer heutigen Grenze weg. Eine ältere App startet nach dem Rückweg ohne Verlust ihrer Sessions.
  - Prüfung: critical · Test mit alter Datei und Rückweg · manual

## Comments

- 2026-12-28: Läufe der Inbox-Zustellung bleiben bis agent-inbox/72 Läufe ohne Session, danach gehören sie zur Session des Fadens.
