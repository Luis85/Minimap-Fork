# 471: Eine Session führt ein Journal, das der Agent selbst bedient

**What to build:** Der Nutzer richtet an einer Session ein Journal ein: Zweck, Ordner und welche Arten von Einträgen es gibt. Der Agent dieser Session führt es über MCP und CLI. Andere Agenten können es finden, durchsuchen und lesen, aber nicht schreiben.

**Type:** task

**Status:** needs-triage

Meldung: FB-170 · Verwandt: 472 (Journale ansehen), 473 (eigenes Schema), 474 (Faden in der Inbox), 238 und 239 (eigenen Chat verknüpfen), 272 (Eventlog in der Inbox), 458 und 460 (sparsame Werkzeuge), 463 (Gesamtleiter), 470 (Nudges), agent-inbox (Unterhaltungen in `.minimap/chats/`)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 30.12.2026: „ich möchte an einer session ein journal konfigurieren können um den Agent zu bitten hier logbuch zu führen. Das journal kann zum Beispiel von einem Feedback Kanal geführt werden um eine geordnete Übersicht zu gewährleisten. Das journal muss dann vom Agenten per CLI/MCP voll bedienbar sein. Der user konfiguriert pfad (default .minimap/journals) und Entitäten Schema (schlage defaults vor). Agenten können andere journale auflisten, durchsuchen, ansehen aber nicht schreiben wenn sie nicht mit der session verbunden sind. Eine Session Ein Journal.“

**Nutzen:** Was eine Session über Tage sammelt, bleibt geordnet, übersteht das Verdichten des Verlaufs und ist für andere Sessions auffindbar.

## Befund

**Belegt** (nur gelesen, 30.12.2026):

- Heute führen die Sessions dieses Bereichs solche Journale von Hand als Markdown (`koordination/feedback.md` und weitere). Die Regeln „nur diese Session schreibt“, Spalten und Kennungen stehen nur im Prompt. Jede Änderung schreibt die ganze Datei neu, und Leser suchen neue Einträge mit `grep` und `git diff`.
- Ein Ordner `.minimap/journals` ist im Code und in den ADRs nicht vergeben.
- Vorbild für die Ablage: Die Inbox hält ihre Unterhaltungen als Markdown in `.minimap/chats/`, im bestätigten Hauptordner und von Git ausgenommen (`src/main/agent-inbox/setup-content.ts`).
- Vorbild für „nur die eigene Session“: `chat.links` und `chat.rename` nehmen keine Session als Eingabe, sie gelten immer dem Chat, dessen Token der Aufruf trägt.
- „Journal“ heißen im Code schon interne Protokolle (Ereignisse, Erteilungen, Inbox). Das Glossar braucht einen eigenen Eintrag, damit beides nicht verwechselt wird.

**Grenze:** Ein Agent mit Zugriff auf Dateien kann eine Journaldatei auch ohne die Werkzeuge ändern. Das Schreibverbot gilt für MCP und CLI. Fremde Änderungen an den Dateien kann Minimap nur erkennen und zeigen.

## Vorschlag

**Ablage:** ein Ordner je Journal, `<Pfad>/<journal>/journal.md` für Titel, Zweck und Schema, dazu eine Markdown-Datei je Eintrag mit den Feldern im Kopf. So bleiben Einträge ohne Minimap lesbar, und zwei Änderungen treffen selten dieselbe Datei.

**Schema:** Ein Journal hat eine oder mehrere Arten von Einträgen. Jede Art hat einen Namen, ein Kürzel für die Kennung (`FB-170`) und Felder: Text, Notiz (mehrzeilig), Zahl, Datum, Auswahl, Mehrfachauswahl, Verweis (Ticket, Pull Request, Session, Datei, anderer Eintrag). Felder sind Pflicht oder freiwillig. Kennung, Titel, Zeitpunkte und schreibende Session setzt Minimap immer.

**Mitgelieferte Vorlagen**, jede änderbar:

| Vorlage | Arten und Felder |
| --- | --- |
| **Logbuch** (Vorgabe) | *Eintrag:* Art (Notiz, Entscheidung, Ergebnis, Problem), Text, Verweise |
| **Feedback** | *Meldung:* Wortlaut, Art (Bug, Verbesserung, Idee), Dringlichkeit (blockiert, stört, Idee), Stand (neu, Rückfrage, übergeben, erledigt, verworfen), Tickets · *Frage:* an wen, Text, Antwort, Stand (offen, beantwortet) |
| **Koordination** | *Aufgabe:* wer, Stand (offen, läuft, wartet, erledigt), Verweise · *Entscheidung:* Text, Grund, von wem · *Frage:* wie oben |

**Werkzeuge:** Journale auflisten; Einträge suchen (Text, Art, Feld, Zeitraum, „geändert seit“); einen Eintrag oder das Schema ansehen; im eigenen Journal anlegen, ändern, ergänzen und löschen. MCP und CLI bieten dasselbe.

**Umfang der ersten Fassung:** Vorlagen „Logbuch“ und „Feedback“; anlegen, ändern, löschen, suchen mit „geändert seit“ und lesen; Pfad einstellbar. Eigenes Schema und „Koordination“ folgen in 473. Die Ablage trägt das Schema von Anfang an, damit dafür nichts umgewandelt werden muss.

**Abgrenzung zum Kanal zwischen Sessions** (Skill `session-channel`): Der Kanal verschickt Nachrichten, Aufträge und einen Stand je Rolle über einen Git-Branch, auch zwischen Rechnern. Das Journal hält fest, was eine Session gesammelt hat, und stellt nichts zu. Überschneiden kann sich der Stand je Rolle; der ADR klärt, ob er später aus dem Journal kommt.

## Entscheidung

Der Nutzer am 30.12.2026 („accepted“ zur Empfehlung): Journale kommen nicht ins Git-Repository. Sie bleiben auf dem Rechner, im Hauptordner des Projekts, und sind dort sofort für alle Sessions da, auch aus anderen Worktrees. Je Journal lässt sich das umstellen. Auch die zwei Schritte sind bestätigt: zuerst die fertigen Vorlagen, danach das eigene Schema (473).

## Annahmen

- Eine Session hat höchstens ein Journal, und ein Journal gehört genau einer Session. Endet sie, bleibt es lesbar; der Nutzer kann es einer anderen Session übergeben.
- Schema und Pfad ändert nur der Nutzer. Der Agent darf eine Änderung vorschlagen.
- Lesen dürfen Agenten desselben Projekts, nicht über Projektgrenzen hinweg.

## Abnahmekriterien

- [ ] Vor dem Bau: Ein ADR für 471 bis 474 legt fest: Ablage und Ausnahme von Git, wer schreibt und wer liest, dass fremde Einträge Daten sind, und die Grenze beim direkten Dateizugriff.
  - Prüfung: critical · ADR · Nutzer
- [ ] An einer Session richtet der Nutzer am Rechner und am Handy ein Journal ein: Titel, Zweck, Vorlage und Pfad, vorbelegt mit `.minimap/journals`.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Ein neues Journal ist von Git ausgenommen, auch bei eigenem Pfad. Stellt der Nutzer es um, sagt Minimap vorher, dass die Einträge mit dem Repository öffentlich werden können.
  - Prüfung: critical · Integrationstest · Nutzer
- [ ] Der Pfad liegt im Projekt. Verweise nach außen, auch über symbolische Links, und Ordner mit eigener Bedeutung in Minimap werden mit Grund abgelehnt.
  - Prüfung: critical · Unit- und Integrationstest · manual
- [ ] Nach dem Einrichten weiß der Agent ohne weiteren Prompt, dass er ein Journal führt, wozu und mit welchem Schema. Das gilt auch nach Neustart und Verdichten des Verlaufs.
  - Prüfung: critical · Integrationstest je Anbieter · Nutzer
- [ ] Der Agent legt über MCP und CLI Einträge im eigenen Journal an, ändert, ergänzt und löscht sie. Was nicht zum Schema passt, wird mit Feld und Grund abgelehnt.
  - Prüfung: critical · Vertragstest über beide Wege · manual
- [ ] Schreiben in ein fremdes Journal ist nicht möglich: Die Werkzeuge nehmen kein Ziel entgegen und lehnen ohne eigenes Journal mit Grund ab.
  - Prüfung: critical · Test mit zwei Sessions · manual
- [ ] Jeder Agent des Projekts kann alle Journale auflisten, durchsuchen und ansehen, auch aus einem anderen Worktree und bei beendeter Session.
  - Prüfung: critical · Integrationstest mit zwei Worktrees · manual
- [ ] Einträge aus fremden Journalen sind für den lesenden Agenten als Daten gekennzeichnet, nicht als Anweisung.
  - Prüfung: critical · Vertragstest · manual
- [ ] Gleichzeitige Änderungen am selben Eintrag gehen nicht verloren: Wer auf einem alten Stand schreibt, bekommt den neuen und schreibt nichts.
  - Prüfung: critical · Unit-Test · manual
- [ ] Suchen liefert Kennung, Titel und Stand in Seiten, den vollen Text nur auf Anfrage. Bei 1.000 Einträgen bleibt eine Antwort unter 4.000 Zeichen.
  - Prüfung: review · Messung · manual
- [ ] Eine von außen geänderte oder beschädigte Datei erscheint mit ihrem Grund, statt zu verschwinden.
  - Prüfung: review · Integrationstest · manual
- [ ] Ein Agent kann ein fremdes Journal abonnieren und wird bei neuen oder geänderten Einträgen mit deren Kennung geweckt, unter derselben Erlaubnis wie bei Dateien.
  - Prüfung: standard · Integrationstest · manual
- [ ] Beim Löschen eines Chats mit Journal sagt die Rückfrage, dass das Journal bleibt, und bietet an, es mitzulöschen. Der Speicher ist in `app-data-stores.ts` beschrieben (ADR 0067).
  - Prüfung: critical · Integrationstest · Nutzer
- [ ] Ohne diese Wahl löscht das Löschen von Session, Worktree oder Verknüpfung kein Journal.
  - Prüfung: critical · Integrationstest · manual

## Comments

- 30.12.2026, Feedback: Angelegt. Probe aufs Exempel wäre `koordination/feedback.md`: Passt es ohne Verlust in die Vorlage „Feedback“, reicht das Schema.
- 30.12.2026, Feedback: Nach den Vorgaben der Projektleitung ADR, Löschen und kleinere erste Fassung ergänzt; eigenes Schema nach 473. `koordination/` bleibt, bis sich das Journal an `feedback.md` bewährt hat. Vorschlag der Projektleitung: nach 0.1.2.
