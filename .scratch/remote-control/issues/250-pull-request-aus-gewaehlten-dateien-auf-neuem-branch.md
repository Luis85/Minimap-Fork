# 250: Pull Request aus gewählten Dateien auf einem neuen Branch

**What to build:** Im Blatt aus 249 wählt der Nutzer, welche Änderungen in den Pull Request kommen. Minimap legt dafür einen neuen Branch an, auch aus dem Hauptordner oder als weiteren Pull Request eines Chats.

**Type:** task

**Blocked by:** 249

**Status:** ready-for-agent

Meldung: FB-053 (Stufe 2) · Verwandt: 212 (heutiger Knopf), 249 (Blatt)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: „wenn ich auf den create PR button clicke soll es immer möglich sein einen neuen PR zu öffnen.“

**Nutzen:** Auch dort, wo 249 nur den Grund nennen kann, kommt der Nutzer vom Handy aus zu einem Pull Request.

## Befund

**Belegt** (nur gelesen, `chat-publisher.ts`, `work-publish.ts`): Der Rechner lehnt den Hauptordner, geteilte Worktrees und Branches mit Commits von vor dem Worktree ab. Zu einem Branch mit offenem Pull Request liefert er dessen Nummer, statt einen neuen anzulegen.

**Folgerung:** Der Rechner muss gewählte Änderungen in einen eigenen neuen Branch übernehmen, ohne den Ordner zu verändern, in dem der Chat arbeitet.

## Abnahmekriterien

- [ ] Aus dem Hauptordner, einem geteilten Worktree und einem Branch mit älteren Commits entsteht ein Pull Request auf einem neuen Branch, der genau die gewählten Änderungen enthält. Dateien, Vormerkungen und Branch des Ordners, in dem der Chat arbeitet, sind danach unverändert.
  - Prüfung: critical · Test mit echtem Git je Fall
- [ ] Änderungen, die nicht sicher von diesem Chat stammen, sind als solche gekennzeichnet und nicht vorausgewählt.
  - Prüfung: critical · Unit-Test
- [ ] Bei schon vorhandenem Pull Request legt das Blatt einen weiteren auf einem neuen Branch an. Vorausgewählt sind nur Änderungen, die der vorhandene nicht enthält. Bauen sie auf ihm auf, ist er als Basis wählbar.
  - Prüfung: critical · Test mit echtem Git und falschem GitHub
- [ ] Ohne Änderungen öffnet das Blatt, nennt den Grund und legt nichts an.
  - Prüfung: standard · Unit-Test
- [ ] Doppeltes Antippen oder eine verlorene Antwort erzeugt genau einen Pull Request. Scheitert ein Schritt, geht keine Änderung verloren, und ein neuer Versuch ist möglich.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Nichts verlässt den Rechner vor der Bestätigung, und nichts geht hinaus, was nicht im Blatt stand.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Verlangt das Projekt Git-Hooks oder Signaturen, umgeht Minimap sie weiterhin nicht und sagt, wie es am Rechner geht.
  - Prüfung: critical · Unit-Test

## Comments

- 27.12.2026, Feedback: Auf Bitte der Projektleitung aus 249 herausgelöst.
- 27.12.2026, Feedback: Vom Nutzer entschieden: Ohne Änderungen entsteht kein leerer Pull Request. Das Blatt öffnet und sagt, dass noch nichts da ist.
- 27.12.2026, Projektleitung: freigegeben nach 249, mit eigenem Push.
- 27.12.2026, Feedback: Bei schon offenem Pull Request beginnt der weitere über das Menü „⋯“ statt über das Eingabefeld (270, 249).
- 27.12.2026, Projektleitung: **Sprache, vom Nutzer entschieden:** Auch in Chat und Mindmap heißt es „Arbeit“ statt „PR“ oder „Pull Request“, wie im Backlog (323). Das gilt für alle Beschriftungen aus diesem Ticket; Wörter in Anführungszeichen oben sind entsprechend zu lesen. Den genauen Wortlaut zeigt der Clickdummy.
