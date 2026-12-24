# 78: Terminal-Zugriffe der Kern-Erweiterungen: Prozessbäume, Eingabe und Leasing

**What to build:** Drei Kern-Erweiterungen erreichen Terminals heute über `core.terminals`: `system-monitor` liest Prozessbäume und findet Fenster und Feld für „Zeigen“, `design-studio` tippt einen Verweis in die Eingabe einer laufenden Session, `inbox` leiht eine Session für Hintergrundarbeit und trennt ihr Terminal. Diese Zugriffe gehen danach über Operationen des Session-Kerns, die E92 und E161 zulassen.

**Type:** task

**Blocked by:** agenten-zugriff/48, sessions/69, sessions/71, sessions/77, sessions/79, sessions/92, sessions/93, design-studio/39

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 92, 117, 127, 137, 161, 194

**Anforderungen:** A10, A24

Einträge, die dieses Ticket entfernt (3 von 122 in `tests/lint/core-glieder-erlaubt.ts`): `system-monitor`: `terminals`; `design-studio`: `terminals`; `inbox`: `terminals`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md). Den Weg aus dem Status nennt die Einordnung in Abschnitt 9 (Lücken L2 und L3) und Abschnitt 10; offen bleibt Frage 6 dort: ob der Katalog eine Operation bekommt, die für `owner` in ein Terminal tippt. Belege: `src/main/ipc/plugins/design-studio/studio-handoffs.ts:116-119`, `src/main/studio/handoff-queue.ts:168-178`, `src/shared/studio/handoff.ts:45` (kein Feld für den Aufrufer). Widerspruch zum Nachbarn: design-studio/39 behält „den einen Weg in die Terminals (`terminals.beginPrompt`)“, dieses Ticket entfernt das Glied; `sessions.typePrompt` ist der Weg für beide.

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] `system-monitor` liest Prozessbäume und den Ort eines Terminals über `sessions.processes`; die Umgebung der Seite, der ein Terminal gehört, nennt `windows.environmentOf`.
  - Prüfung: standard · Test des Monitors ohne das Glied · manual
- [ ] `design-studio` tippt nur für Aufträge, die `owner` eingereiht hat: Der Auftrag trägt seinen Aufrufer im Journal (design-studio/39), der Takt ruft `sessions.typePrompt` mit ihm, und das Tor weist jeden anderen ab (E92, E127, E161). Ein Auftrag ohne das Feld gilt als von `owner` eingereiht. Die Tippsperre gilt weiter.
  - Prüfung: critical · Test je Art von Aufrufer, vor und nach einem Neustart; Test der Tippsperre · manual
- [ ] `inbox` leiht eine Session für Hintergrundarbeit über `sessions.lease` und übernimmt ein Terminal über `sessions.takeOver`, ohne dass zwei Prozesse in sie schreiben (A24).
  - Prüfung: critical · Test mit einer Session, an der ein Terminal hängt · manual
- [ ] Die 3 Einträge aus dem Hinweis stehen nicht mehr in `tests/lint/core-glieder-erlaubt.ts`; kein neuer kommt dazu.
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` läuft mit der kürzeren Liste · manual
- [ ] Die Probe „Entfernen“ läuft für `system-monitor`, `design-studio`, `inbox`.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
