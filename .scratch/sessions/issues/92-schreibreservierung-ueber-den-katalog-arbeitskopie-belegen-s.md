# 92: Schreibreservierung über den Katalog: Arbeitskopie belegen, Session leihen, Terminal übernehmen

**What to build:** Drei Wege, die Kern-Erweiterungen heute über `core` nehmen, werden Operationen des Session-Kerns: eine Arbeitskopie für eine schreibende Aktion belegen, eine Session für Hintergrundarbeit leihen und ein Terminal übernehmen. Alle drei halten die Regel „ein Schreiber je Session“ (A24).

**Type:** task

**Blocked by:** 71, 73, agenten-zugriff/48

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 137, 161

**Anforderungen:** A10, A24

Lücken L1 und L2 in Abschnitt 9 der [Einordnung](../../architecture/research/einordnung/e-host-dienste.md). Belege am Code: `claimWriter` in `src/main/ipc/plugins/git/routes/git-writer.ts:60`, `withBackgroundLease` in `src/main/ipc/plugins/inbox/parts.ts:93`, `stopSession` mit `closeTerminal` und `forgetLocation` in `src/main/ipc/plugins/inbox/take-over.ts:22-30`. 71 reserviert je Session; dieses Ticket legt die Operationen darüber. Die Kennungen sind Vorschläge nach E146. Es brauchen sie erweiterungen/58, erweiterungen/76, erweiterungen/78 und erweiterungen/79.

## Abnahmekriterien

- [ ] `sessions.claimFolder` belegt eine Arbeitskopie für die Dauer einer schreibenden Aktion; schreibt dort eine native Session, antwortet sie mit einem geschlossenen Grund. Die Belegung endet mit dem Bereich des Aufrufers.
  - Prüfung: critical · Test mit einer schreibenden nativen Session; Test: Bereich endet, Belegung fällt · manual
- [ ] `sessions.lease` leiht eine Session für Hintergrundarbeit; hängt ein Terminal an ihr oder hat ein anderer sie geliehen, antwortet sie mit einem geschlossenen Grund.
  - Prüfung: critical · Test mit einer Session, an der ein Terminal hängt; Test mit zwei Leihern · manual
- [ ] `sessions.takeOver` trennt das Terminal einer Session, beendet ihren Prozess und frischt die Liste der Sessions auf; tippt gerade jemand, antwortet sie mit einem geschlossenen Grund und ändert nichts.
  - Prüfung: critical · Test mit Tippsperre; Test: Liste nach der Übernahme aktuell · manual
- [ ] Die drei Operationen stehen im Katalog, schreibend, mit der Stufe `control`.
  - Prüfung: standard · Test: `catalog.list` nennt sie; ein Aufruf mit geringerer Stufe wird abgewiesen · manual

## Comments
