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
