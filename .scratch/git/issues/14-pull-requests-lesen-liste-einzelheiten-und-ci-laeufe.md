# 14: Pull Requests lesen: Liste, Einzelheiten und CI-Läufe

**What to build:** Ein Aufrufer liest die Pull Requests einer Umgebung, die Einzelheiten eines Pull Requests und seine CI-Läufe mit Protokollen, ohne Fenster.

**Type:** task

**Blocked by:** agenten-zugriff/54, workflow-board/68, 13

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · Entscheidungen 76, 116, 124, 143, 146, 97, 107, 200

**Anforderungen:** A2, A4, A5

Einträge (4): `pullRequests.list`, `pullRequests.inspect`, `pullRequests.workflows` und seit Pull Request #336 `pullRequests.cancel` ([Tabelle zu #336](../../architecture/research/einordnung/c-azure-devops.md)). Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/a-git.md), Gruppe G5. Präfix der Operationen: `pullRequests.*` (E146). Abweichung von der Erhebung: G5 ist in vier Gruppen geteilt, weil `pullRequests.change` nach E124 je Art eine Operation wird und `approve` und `merge` dem Menschen vorbehalten sind. Nicht in der Tabelle: #333 ergänzt im Vertrag `pull-requests.watch-state`, `read-now`, `claim` und `release-claim`, #358 zwei Fähigkeiten zum Lesen von Pull Requests; das zweite Kriterium ordnet sie vor dem Bau ein.

**Wartet auf:** Pull Request #333 (Autopiloten) in `main` (E143; #358 ist seit dem 24. Dezember in `main`)

Ein gekoppeltes Gerät ruft von den Operationen dieses Tickets nur `pullRequests.list` und `pullRequests.inspect`, mit Namen und Zustand der Checks (E200, agenten-zugriff/49). `pullRequests.workflows` steht in keiner Form in seiner Liste.

## Abnahmekriterien

- [ ] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
- [ ] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
- [ ] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
- [ ] Ein Aufrufer unter der Stufe der Tabelle wird mit einem geschlossenen Grund abgewiesen; keine Antwort enthält ein Geheimnis (Schlüssel, Token).
  - Prüfung: standard · Test je Art von Aufrufer und Stufe · manual
- [ ] `pullRequests.workflows` wird je `op` eine Operation (E116): `list` und `logs` lesen und stehen hier; `rerun` und `failed` stehen in 20.
  - Prüfung: standard · Test je `op` · manual
- [ ] Die Operationen trägt die Kern-Erweiterung `pull-requests` bei; abgeschaltet fehlen sie in `catalog.list`. Ohne Netz antworten sie mit `offline`, nicht mit einer leeren Liste.
  - Prüfung: standard · Test mit dem Schalter der Erweiterung; Test ohne Netz · manual
- [ ] Ein Pull Request nennt seine Plattform als Wort (`platform.kind`: `github` oder `azure-devops`), Repository und Nummer in deren Form; `pullRequests.list` nennt dazu die Plattform, zu der `origin` gehört. Kein Feld und keine Beschreibung der Operationen setzt GitHub voraus, wo beide gelten. Was es nur bei GitHub gibt (`pullRequests.workflows`), antwortet bei Azure DevOps mit einem geschlossenen Grund, nicht mit einer leeren Liste.
  - Prüfung: standard · Test je Operation mit einem Pull Request je Plattform und einem ohne · manual
- [ ] Ist die Kern-Erweiterung `azure-devops` aus oder die Verbindung auf diesem Rechner nicht bestätigt, geht kein Aufruf an den Dienst. `pullRequests.list` zeigt den letzten Stand, und `pullRequests.inspect` nennt den Grund (`switched-off`, `not-connected`), auch neben einem lokalen Vergleich. Dasselbe gilt für die übrigen Gründe der Plattform: Keiner wird still zu „nichts da“.
  - Prüfung: critical · Test je Grund; Test zählt die Aufrufe der Fähigkeit `pull-request-source` · manual
- [ ] `pullRequests.inspect` nimmt `local` und vergleicht dann nur lokale Commits, ohne die Plattform zu fragen. `call` und `pullRequests.cancel` gibt es im Katalog nicht: Bricht der Aufrufer ab oder endet seine Verbindung, endet der Abruf samt dem Programm der Plattform, und kein anderer Aufruf.
  - Prüfung: standard · Test: zwei gleichzeitige Abrufe, einer bricht ab; Test: `local` ohne Netz · manual

## Comments

- 2026-12-25 (ABGLEICH-4): Pull Request #333 hat dem Fenstervertrag weitere lesende Einträge gegeben, die dieses Ticket noch nicht nennt: `pull-requests.claims` (die bekannten Ansprüche aller offenen Ordner für den Stapel, ohne GitHub neu zu lesen, workflows/90) mit dem Ereignis `pull-requests.claims-changed`. Es gehört zu den Einträgen, die das zweite Kriterium vor dem Bau einordnet, neben `watch-state`, `read-now` und `claim`. Zu klären ist dabei: Die Antwort geht heute über den Ordner des Aufrufers hinaus, das dritte Kriterium verlangt Daten nur dieses Ordners.
- 2026-12-25 (ABGLEICH-4): Das Label `fastlane` liest dieses Ticket nur, etwa in `pullRequests.list`. Setzen und Entfernen ist dem Menschen vorbehalten (E264, ergänzt E124 und E258); keine Operation dieses Tickets ändert es.
- 2026-12-25 (Entscheidung des Art-Directors): `pull-requests.claims` geklärt. Für Agenten filtert die Operation auf den Ordner des Aufrufers, wie das dritte Kriterium es verlangt; das Fenster behält die ganze Sicht. Dazu ein Test: Ein Agent mit Freigabe für Ordner A sieht nichts aus Ordner B.
- 2026-12-25 (Einordnung von #336): Die letzten drei Kriterien neu, kein vorhandenes geändert. `PullRequest.github` heißt jetzt `platform`; `inspect` nimmt `call` und `local`, und `cancel` ist ein neuer Eintrag. „Ohne Netz `offline`“ gilt für GitHub weiter; `az` unterscheidet das nicht immer und antwortet dann mit seinem eigenen Grund (`unavailable`, `timeout`). `watch-state`, `read-now`, `claim`, `release-claim`, `claims` und `set-fastlane` kennen nur GitHub (Nachtrag in ADR `0058-pull-requests-ueber-eine-plattform`); ob Azure DevOps folgt, ist azure-devops/15.
