# Dokumente für den zweiten Meilenstein

## `pr-369/entscheidungen-289-hinweis`

**Mergebar** auf `6f6858329b94c134ea7f63d1f96a1e8fbdad9f9c`, nach oder zusammen mit `entscheidungen-289` `dab53532f4c6777faf1d0cb45a3f5054d32399fc`, auf dem es mit einem Commit aufbaut; wie jenes erst nach `main-336`.

Eine Zeile unter `## Comments` in agenten-zugriff/67, kein Kriterium und keine Entscheidung geändert. Sie nennt sich selbst einen Hinweis und sagt, dass niemand mit einer echten Unit gemessen hat. Die Aussage zu `SYSTEMD_EXEC_PID` habe ich nicht im Handbuch nachgeschlagen. `check:fast` gegen `dab53532f`: 466 Tests in 20 Dateien grün.

## `pr-369/entscheidungen-291`

**Mergebar** auf `d02cccae51119ae1e0d583f3226fb7ed3f7d5e3f` für `pr-369/stand-m2`. Eigener Umfang: ein Commit auf `82b638b07` (`pr-369/m1-dokumente`, vom ersten Review freigegeben), fünf Dokumente.

- E291, E292 und E293 geben die Antworten des Nutzers richtig wieder; im Leitstand unter `answers` nachgelesen (`big-brain-wort`, `claude-fehlt-haelt`, `stopp-spaete-antwort`). Der Satz in MI-10 passt zu E293.
- `check:fast` gegen `82b638b07`: Tests grün; oxlint brach wegen Speichermangel auf dieser Maschine ab, der Commit ändert nur Markdown.
- Gegen `stand-m2` `a676482a2` gibt es einen Konflikt, nur in `baubericht.md`.
- **Folge für M2:** E292 ist noch nicht gebaut (M2-18), E293 kommt mit der Behebung zu M2-9.

### Neuer Stand `663bd6a5a9eb786df99eeda921cdd3815f533e08`

**Mergebar** für `pr-369/stand-m2`, ersetzt `d02cccae5`. Nur der Unterschied gelesen: agenten-zugriff/68 und die nachgezogenen Zahlen, Pakete und Zeilen im Plan.

- Die Aussagen zum Code (`aggregateSessionProviders`, `claudeMissing` mit `claudeChosen` in `sandbox-deletion-parts.ts`, `held.ts`) stimmen. M2-19 ist richtig 33 zugeordnet. Die Messungen mit bash habe ich nicht wiederholt.
- Läufe: 627 Tests, die Dokumente, Tickets und Akten lesen, und 64 Regeltests grün. Kein volles `check:fast`.
- **Offen für den Nutzer:** Die Ausnahme „keine bekannte Session und nie eine Antwort von `claude agents`: nichts hält“ schränkt den Wortlaut von E292 ein („Scheitert die Abfrage aus einem anderen Grund, hält er weiter“) und berührt E263. Das ist eine Entscheidung des Nutzers, keine Auslegung. Empfehlung: annehmen, so ist es in 33 schon gebaut. Bis dahin baut 68 diesen Teil nicht um. Der Merge wartet nicht darauf, weil Plan und Ticket die Festlegung als nicht gefragt kennzeichnen.

## `pr-369/fehler-aus-main`: Ticket agent-inbox/67

**Mergebar** auf `56b28ca0d3cfcb1763428a850eccf123031ed078` für `pr-369/stand-m2`, konfliktfrei gegen dessen Stand. Zwei Commits auf `e264dca2a`, nur das Ticket. Es deckt M2-20; die Nummer 67 ist auf keinem anderen Branch vergeben. 491 Tests, die Tickets und Dokumente lesen, und 64 Regeltests grün. Die Nachstellung in `main` habe ich nicht wiederholt.

**Der zweite Fund gilt in `stand-m2` weiter:** `manageChain` in `src/main/ipc/routes/inbox.ts` holt zuerst den Stamm des eigenen Ordners und bricht bei einer Sperre ab, bevor es einen Ordner anhält (gelesen). `pr-369/befunde-notstopp` `e16a0bda7` behebt das schon mit `stopAll`: zuerst alle bekannten Ordner, danach der eigene. Als M2-29 bei Improvement, damit der Test an der Route mit zwei Ordnern und einer Sperre dazukommt.

### E294, Stand `72d555fb59990bc1e9302da3da86e8208b796422`

**Mergebar** für `pr-369/stand-m2`, konfliktfrei gegen `21c7251f8`. E294 gibt die Antwort des Nutzers richtig wieder (`claude-nie-geantwortet`, 19:52 UTC, im Leitstand nachgelesen). 64 Regeltests zu Dokumenten grün.

**M2-41 (P2, owner art-director):** `zielarchitektur.md` Zeile 893 nennt die Ausnahme weiter „eine Festlegung der Leitung, nicht eigens gefragt“; seit E294 stimmt das nicht mehr. Mit der nächsten Änderung am Plan.

## `pr-369/fehler-aus-main`: vier weitere Tickets

**Mergebar** auf `31a1c8d47be8d3ffdd7fa76a328d8a630ad79065` für `pr-369/stand-m2`, konfliktfrei gegen `21c7251f8`; enthält agent-inbox/67 aus `56b28ca0d`. Ganz gelesen, nur Tickets, alle `needs-triage`, die Nummern sind auf keinem anderen Branch vergeben. 64 Regeltests zu Dokumenten grün.

- native-pull-requests/30, 31 und 32 decken M2-33, M2-34 und M2-35 und gehen in den Kriterien weiter als die Befunde. Die zwei offenen Punkte in 31 stehen dort richtig zur Triage.
- releases/27 deckt M2-43. **Nachgemessen, wie erbeten:** Im Umbau mit der Behebung zu AZURE-1 (`3f5eefffb`) liest `readRelease` 16.000 Schlüssel in 0,27 s; das Lesen ist dort nicht betroffen. Speichern dauert bei 8.000 Schlüsseln 1,2 s und bleibt offen (ein Lauf, CPU-Zeit).

## `nachtrag-nach-m1` auf `034b30e73c34f3cd4ccfbe9ecc4fd47fc39a184c`

**Urteil: mergebar**, nach agenten-zugriff/35 und workflow-board/67. Zwei Commits auf `e8b05e8e5`, nur Dokumente und Tickets.

- **Umnummerierung:** Alle Verweise des Umbaus zeigen auf 68, 69 und 70. Was noch `agent-inbox/60` bis `62` nennt, meint die Tickets aus `main` (Gemini, Ollama, Antwort an die echte Session).
- **BERICHT-1:** Stichprobe an den genannten Commits richtig: workflows/78, sessions/94, studio-ecs/35, geteilte-domaene/15, STATIK-1.
- **Kit:** Mit einer gekoppelten Akte der Fassung 4 nachgestellt: `stand`, `blocker` und `prs` nennen sie „hat eine unbekannte Fassung“ und enden mit 1.
- **ADR 0059:** Die Sätze zu E270, E274, E284 bis E286, E289, E292 und E294 stimmen mit dem Plan überein. M2-41 ist weg.
- **Läufe:** 1299 Regeltests, 3153 Tests zu Skripten und Workflow, Formatprüfung grün.
- **Konflikte beim Merge:** der Kopf von ADR 0059 mit 35 (beide Seiten vereinigen) und eine Zeile in workflow-board/72 mit 67. Dort gilt die Seite von 67, denn „noch in Arbeit“ stimmt nach dem Merge nicht mehr.

## `entscheidungen-295` auf `d946d5a91ca22563541d99c311d66ed96fc31642`

**Urteil: mergebar.** E295 und E296 im Plan, dazu ein Kommentar in native-pull-requests/29. Beide Antworten des Nutzers im Leitstand im Original gelesen (25. Dezember 2026, 21:33 UTC); Fragen, Empfehlungen und Einträge stimmen überein.

## `fehler-aus-main` auf `947ccf603c4b408875dfb1eba795ef80ddee2a66`

**Urteil: mergebar.** Neu sind agent-driven-interactions/83 (M2-48) und eine Ergänzung in releases/27. Die Tabelle deckt sich mit der eigenen Probe an Grilling, Compose und `readGuestState`; die Frage einer eigenen Seite kommt dazu, hier nicht nachgestellt. **Stufe bleibt P1**, wie QUIZ-1: Es braucht eine bestimmte Kennung des Agenten, und keine gespeicherte Datei geht verloren.

## `fehler-aus-main` auf `eb8ce6b47603278f128f744eff6c5290b4a4f788`

**Urteil: mergebar**, nur Tickets: workflows/92, infrastructure/41 und 42. **Stufe von workflows/92: P1**, nach demselben Maß wie QUIZ-1 und M2-48, denn ein Lauf kann still mit einem falschen Wert weitergehen. Schon in `main`, selten, hält nach E279 nichts; nicht in M2 bauen. infrastructure/41 und 42 sind P2. Am Text geprüft, nicht nachgestellt.
