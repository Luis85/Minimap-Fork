# 115: Ein Chat ruht, wenn sein Prozess endet

**What to build:** Der Zustand eines Chats hängt nicht mehr an seinem Prozess: Endet der Prozess, ruht der Chat und lässt sich weiterführen. Nur der Nutzer archiviert oder löscht ihn.

**Type:** task

**Blocked by:** 113

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5, [Paket 20](../../architecture/pakete/20-session-kern-zielbild.md) Schritt 5 · Entscheidungen 374, 388

**Anforderungen:** A8, A9, A24, A25

Heute setzt das Ende des Prozesses den Eintrag auf `lifecycle: 'ended'`, und `nativeArchive` lässt nur beendete Sessions ins Archiv. Dieses Ticket trennt im Kern zwei Fragen: was der Chat tut (arbeitet, wartet, ruht, unklar) und ob ein Prozess lebt. Die Wörter in der Oberfläche ändert 116; bis dahin zeigt sie ihre heutigen.

`unclear` und `unreconciled` bleiben und sperren den Schreiber. Neue Wörter im Eintrag brauchen 102.

## Abnahmekriterien

- [ ] Endet der Prozess, von selbst, durch Anhalten, mit dem Kern oder durch einen Absturz mit belegtem Ende, ruht der Chat; der Grund bleibt am Eintrag. Kein Weg außer dem Nutzer archiviert oder löscht ihn.
  - Prüfung: critical · Test je Art und Ursache; Suche nach Aufrufern von Archivieren und Löschen · manual
- [ ] Ist das Ende nicht belegt, ist der Chat „unklar“ und nie ruhend; niemand startet einen zweiten Prozess.
  - Prüfung: critical · Test mit überlebendem Prozess je Art · manual
- [ ] Einen ruhenden Chat führt der Nutzer weiter wie heute einen beendeten; bis dahin startet kein Prozess. Eine geänderte Anmeldung fragt weiter nach.
  - Prüfung: critical · Test je Art: weiterführen, ein Prozess, dasselbe Gespräch; Test mit anderem Konto · manual
- [ ] Archivieren geht aus der Ruhe heraus. Arbeitet oder wartet der Chat, antwortet der Dienst mit einem geschlossenen Grund.
  - Prüfung: standard · Test je Zustand · manual
- [ ] Gespeicherte Zeilen mit `ended` gelten als ruhend, `lost` als `unclear` (99). Eine ältere App zeigt nach dem Rückweg jeden Chat und startet keinen doppelt.
  - Prüfung: critical · Test des Umzugs und des Rückwegs mit Zeilen jedes Zustands · manual
- [ ] `sessions.end` hält an und behält seinen Namen; die Beschreibung im Katalog sagt, dass der Chat danach ruht. `sessions.list`, `watch` und `session.ended` nennen weiter die heutigen Wörter, das neue kommt als eigenes Feld dazu.
  - Prüfung: standard · Test der Antworten vorher und nachher; `docs/breaking-changes.md` · manual

## Comments

- 2026-12-28: Vorschlag des Schnitts, vom Architekten zu bestätigen: Der öffentliche Name `sessions.end` bleibt, weil CLI, MCP und Workflows ihn nutzen.
