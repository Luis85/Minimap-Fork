---
stage: verify
---

# 48: Erweiterungen am Tor: Art `plugin`, Aufrufer einer Kern-Erweiterung, Feld `calls`

**What to build:** Eine Erweiterung erreicht Operationen des Katalogs nur durch das Tor. Ein Nutzer-Plugin ruft immer als Art `plugin`; der Handler einer Kern-Erweiterung ruft mit dem Aufrufer der Anfrage, die er bedient, und nur ihre Arbeit ohne Aufrufer läuft als `plugin` (E161). Welche Operationen eine Erweiterung rufen darf, steht im Feld `calls` (E162, E183). Ein Handler ruft über `context.call` weiter; die Regeln des Weiterrufs nennt E210. Ein Aufrufer darf ohne Umgebung sein (E217), einen gespeicherten Aufrufer gibt es nicht (E216).

**Type:** task

**Blocked by:** 43, 44

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 3 · Entscheidungen 86, 107, 161, 162, 164, 183, 80, 210, 216, 217, 226

**Anforderungen:** A3, A10

Stand nach Pull Request #351: `definePlugin` hat schon ein Feld `operations` (`src/shared/plugins/define.ts`). Es nennt die Operationen, die eine Kern-Erweiterung zum Katalog beiträgt, und ihr Haupt-Teil gibt unter demselben Namen die Handler (`defineMainPlugin`). Das Feld aus E162 (welche Operationen sie rufen darf) heißt darum `calls` (E183).

**Wartet auf die dritte Prüfung des Entwurfs:** zweiter [Bericht](../../architecture/research/einordnung/m-zweite-pruefung-host-dienste.md), Befunde N1 bis N21. Die dritte Fassung der [Einordnung](../../architecture/research/einordnung/e-host-dienste.md) arbeitet sie und die Entscheidungen E209 bis E218 ein; die Kriterien folgen ihr. Die dritte Prüfung vom 25. Dezember 2026 hat die dritte Fassung nicht bestanden: kein P0, drei P1 ([Bericht](../../architecture/research/einordnung/o-dritte-pruefung-host-dienste.md)). Die Antworten des Nutzers stehen in E225 bis E233 und sind in der vierten Fassung eingearbeitet. Die schmale Nachprüfung gegen die drei P1 ist bestanden; das Ticket ist freigegeben (E230).

Stand des Tors auf Pull Request #351 (`256db9c39`; bei der dritten Prüfung stand der Zweig fünf Commits weiter auf `ea9aeed8d`, `gate.ts`, `caller.ts` und `token-hold.ts` unverändert), an dem die Kriterien 4, 7 und 8 ansetzen: `Caller.environment` ist Pflicht (`src/shared/agent-api/caller.ts:45-47` auf #351); ein Token mit Lauf gilt für Operationen mit `callers` gleich `own-runs` nur aus seinem Arbeitsordner, für alle anderen aus seiner Umgebung samt Worktrees (`src/main/agent-api/token-hold.ts:3-7,11-12,72-82` auf #351); diese Bindung prüft `admitted` und entfernt den Halt aus dem Aufrufer (`src/main/agent-api/gate.ts:142-154` auf #351); `open()` lässt `own-runs` zu, sobald `caller.run` gesetzt ist (`gate.ts:131-132`), und `access.check` legt eine Zugriffsanfrage an (`gate.ts:206,213`). Regeln und Vorschläge V1 bis V4 und V17 (der Einstieg des Weiterrufs): Abschnitt 3 der [Einordnung](../../architecture/research/einordnung/e-host-dienste.md), „Weiterruf durchs Tor“ und „Aufrufer ohne Umgebung“. Den Kontext der Erweiterung mit `call` baut erweiterungen/57; die Probe dafür ist erweiterungen/95 (E218).

## Abnahmekriterien

- [x] Der Aufruf trägt die Kennung der Erweiterung und, wenn er eine hat, seine Umgebung: Ein Nutzer-Plugin ruft für die Umgebung, in der es eingeschaltet ist; eine Kern-Erweiterung läuft einmal für die App und nennt bei Arbeit ohne Anfrage die Umgebung je Aufruf oder keine (E217). Eine abgeschaltete Erweiterung erreicht das Tor nicht; nennt ein Aufruf eine Umgebung, die nicht offen ist oder für die die Erweiterung aus ist, antwortet das Tor mit einem geschlossenen Grund.
  - Prüfung: critical · Test mit dem Schalter der Erweiterung; Test: Takt mit Umgebung, ohne Umgebung, mit einer nicht offenen Umgebung und mit einer, für die die Erweiterung aus ist · manual
  - Beleg: test · `onward.test.ts`: mit, ohne, nicht offene und ausgeschaltete Umgebung; `contributed-operations.test.ts`: Schalter der Liste; `host-callers.test.ts`: aus einem Ordner nur für ihn · d4d3addd
- [x] Welche Operationen eine Erweiterung rufen darf, steht im Feld `calls` ihres Manifests (Nutzer-Plugin) oder ihrer Daten (Kern-Erweiterung) und gilt erst nach der Vertrauensfrage. Ein Manifest ohne das Feld erreicht genau die Operationen der API v1.
  - Prüfung: critical · Test: Operation außerhalb des Feldes wird abgewiesen; Test mit einem Manifest ohne Feld · manual
  - Beleg: test · `host-callers.test.ts`: ohne `calls` genau die Grundfläche; `user-extensions-host.test.ts`: ohne Vertrauen läuft der Haupt-Teil nicht · d4d3addd
- [x] Eine Operation mit dem Merkmal „nur der Mensch“ weist das Tor auch für `plugin` ab.
  - Prüfung: critical · Test zusammen mit 44 · manual
  - Beleg: test · `onward.test.ts` und `host-callers.test.ts`: `human-only` für `plugin`, auch wenn das Manifest die Operation nennt · d4d3addd
- [x] Der Handler einer Kern-Erweiterung ruft das Tor über `context.call(operation, input, { signal })` mit Art, Kennung, Stufe und Umgebung des Aufrufers seiner Anfrage. Der Weiterruf steigt hinter der Prüfung des Eingangs ein: Die Bindung eines Tokens an seinen Arbeitsordner prüft das Tor einmal, am Eingang der äußeren Anfrage. Jeder Weiterruf wird auf `calls` der rufenden Erweiterung und auf die Stufe des Aufrufers geprüft und antwortet mit dem Wert der Operation, einem ihrer Gründe oder einem Grund des Tors; er endet spätestens mit der Anfrage, deren Aufrufer er trägt, auch wenn der Handler ein eigenes `signal` mitgibt (E210).
  - Prüfung: critical · Test je Art: Anfrage aus dem Fenster, von `minimap-agent`, von `external`; Test: Der Weiterruf eines Laufs, dessen Token an einen Arbeitsordner gebunden ist, wird nicht erneut am Ordner geprüft; Test: Die Anfrage endet, der wartende Weiterruf endet; Test: Ein Weiterruf mit eigenem Signal endet, sobald die Anfrage endet · manual
  - Beleg: test · `onward.test.ts`: je Art, Ordner des Tokens nur einmal geprüft, Ende mit der Anfrage auch mit eigenem Signal · d4d3addd
- [x] Arbeit ohne Anfrage (Takt, Start, Beobachter) kommt als `plugin` mit der Kennung der Erweiterung an und nennt die Umgebung je Aufruf; ohne Umgebung antworten ihr nur die profilweiten Operationen (E80, E217). Einen gespeicherten Aufrufer gibt es nicht: Kein Auftrag trägt einen Aufrufer über das Ende seiner Anfrage oder über einen Neustart (E216). Hält der Kern einen Auftrag über das Ende der Anfrage hinaus (`sessions.typePrompt`), hält er Text und Session und keinen Aufrufer: Das Recht ist bei der Annahme geprüft, und das spätere Tippen ist kein Aufruf am Tor (E226); gebaut und geprüft wird das in sessions/93.
  - Prüfung: critical · Test mit einem Takt mit und ohne Umgebung; Test: Eine Operation eines Ordners antwortet einem Aufruf ohne Umgebung mit einem geschlossenen Grund; Suche: kein gespeichertes Feld für einen Aufrufer · manual
  - Beleg: test · `onward.test.ts`: Takt mit und ohne Umgebung; Suche: kein gespeichertes Feld für einen Aufrufer · d4d3addd
- [x] Ändert sich `calls`, ändert sich der Inhalt der Erweiterung, und die Vertrauensfrage kommt erneut.
  - Prüfung: critical · Test mit geändertem Feld · manual
  - Beleg: test · `user-extensions-host.test.ts`: anderes `calls`, nicht mehr vertraut · d4d3addd
- [x] Ein Weiterruf erreicht keine Operation mit `callers` gleich `own-runs`, auch nicht im Namen eines Laufs, und legt nie eine Zugriffsanfrage an: Fehlt die Stufe, antwortet er mit `no-access`, nie mit `access-pending`, und das Register der Zugriffe bleibt unverändert. Eine Operation außerhalb von `calls` antwortet mit einem Grund aus der geschlossenen Menge des Tors (E210; Vorschlag V1 der Einordnung: `no-access` mit einer Einzelheit, kein neuer Grund).
  - Prüfung: critical · Test: Weiterruf im Namen eines Laufs auf eine Operation mit `own-runs`; Test: Weiterruf ohne Stufe, danach keine Zugriffsanfrage im Register; Test: Operation außerhalb von `calls` · manual
  - Beleg: test · `onward.test.ts`: `own-runs` ist `no-access`, Register unverändert, außerhalb von `calls` `no-access` mit Einzelheit · d4d3addd
- [x] Ein Fenster auf der Startseite ruft als `owner` ohne Umgebung; `Caller.environment` ist dafür optional. Es erreicht die profilweiten Operationen, jede andere antwortet mit einem geschlossenen Grund (E80, E217).
  - Prüfung: critical · Test mit einem Fenster ohne Ordner: Eine profilweite Operation antwortet, eine Operation eines Ordners nennt den Grund · manual
  - Beleg: test · `onward.test.ts`: Startseite erreicht das Profil, sonst `environment-not-open` · d4d3addd

## Comments

- 2026-12-26 (Bau):
  - **Einstieg:** `forExtension(id)` am Tor für Arbeit ohne Anfrage und Nutzer-Plugins; der Handler einer Kern-Erweiterung bekommt `call` und `subscribe` in seiner Anfrage. Einen Handler des Kerns trifft das nicht. Den Kontext der Erweiterung samt Typen je Operation baut erweiterungen/57, eine Methode der API v1 erweiterungen/62; bis dahin ruft noch keine Erweiterung.
  - **Grundfläche der API v1:** `EXTENSION_API_CALLS` nennt `view.windows` und `board.show`. Mehr Operationen, auf die ein Eintrag der API v1 fällt, gibt es im Katalog noch nicht; erweiterungen/62 ergänzt sie.
  - **Fehlt die Stufe,** antwortet ein Weiterruf immer `no-access`, auch wenn sie abgelaufen ist oder beendet wurde (E210 wörtlich genommen).
  - **Eine nicht offene Umgebung** ist `environment-not-open`, nicht `outside-scope` wie in Vorschlag V4: So antwortet auch der Auflöser aus 54. Am Fenster heißt der Grund auf der Startseite weiter `no-environment`.
  - **Nicht gebaut:** Wörter der Vertrauensfrage für `calls` und die Liste der Dateioperationen (erweiterungen/74).
- 2026-12-26 (Gegenprüfung, drei Befunde behoben):
  - `view.capture` und die Handler des Zugriffs behandelten eine Erweiterung wie den Nutzer; jetzt gilt die Ausnahme nur für den Besitzer.
  - Zwei gleichnamige Erweiterungen aus verschiedenen Orten teilten sich ihre Rechte. Der Aufrufer nennt jetzt die Instanz.
  - Ohne Umgebung konnte auch eine abgeschaltete oder an einen Ordner gebundene Erweiterung rufen. Jetzt zählt auch dort, ob sie gilt (`appliesIn`).
