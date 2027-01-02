# 382: Was zu einem Chat gehört, hat eine saubere Ablage

**What to build:** Alles, was Minimap zu einem Chat merkt, liegt nach einer Regel ab, und mit dem Chat verschwindet auch der Rest.

**Type:** refactor

**Status:** ready-for-agent

Verwandt: 375 (jeder Chat einzeln gespeichert), 381 (jede Ablage messbar), [Plan Persistenz](../../architecture/specs/persistenz.md)

## Anlass

Der Nutzer, 29.12.2026: „wir wollen vor dem merge einen sauberen stand und saubere datenstrukturen haben. Beauftrage diesen Improvement und Polishing auch noch“.

## Befund (Code gelesen, Projektleitung, 29.12.2026)

- #372 bringt gegenüber `main` 14 neue Dateien im Profil. Ihre Formate sind noch nicht auf `main`; jetzt lassen sie sich am billigsten ändern. Am Server des Nutzers sind einige schon in Benutzung.
- **Ein Chat, viele Dateien:** Weckungen, Verknüpfungen, Lesestand, Favorit, Gruppe, Reihenfolge, wartende Nachrichten, gegebene Erlaubnisse und Zuordnung zum Board liegen je in einer eigenen Datei (`chat-wakes`, `chat-links`, `chat-reads`, `session-favorites`, `chat-groups`, `chat-order`, `held-messages`, `native-allowed-by`, `board-sessions`), dazu `native-owner-options` schon auf `main`.
- **Vermischte Schlüssel:** `chat-reads.json` hält unter `since` eine Zeitangabe neben den Kennungen der Chats.
- **Aufräumen, zu prüfen:** Eine gemeinsame Stelle, die beim Löschen eines Chats alle diese Einträge entfernt, habe ich nicht gefunden.
- **Uneinheitlich:** Teils prüft ein Schema die ganze Datei, teils einzelne Einträge von Hand; nicht jedes Format nennt eine Formatnummer.

## Weg

1. **Zuerst ein Entwurf des Architekten,** eine Tabelle: Bestand, wem er gehört (Chat, Projekt, Profil), Schlüssel, Aufbewahrung, wer schreibt, wohin. Er entscheidet, was in die Ablage je Chat aus 375 gehört, was getrennt bleibt und warum. Nicht jede Datei muss verschwinden; Reihenfolge und Gruppen gehören zu keinem einzelnen Chat.
2. Dann der Umbau, nach 375 und 381, in eigenem Push.

## Abnahmekriterien

- [x] Der Entwurf steht hier im Ticket, mit Begründung für jeden Bestand, der getrennt bleibt.
  - Prüfung: standard · Review durch Architekt und Projektleitung · standard
- [x] Jede der neuen Dateien folgt einer Form: Formatnummer, ein Schema, Kennungen und Angaben zur Datei getrennt.
  - Prüfung: standard · Test, der alle neuen Bestände abdeckt · standard
- [x] Wird ein Chat endgültig gelöscht, bleibt zu ihm in keinem Bestand etwas liegen. Archivieren behält alles.
  - Prüfung: critical · Test über alle Bestände; ein neuer Bestand ohne Aufräumen macht ihn rot · standard
- [x] Scheitert ein Teil beim Löschen oder Ändern, bleibt kein halber Stand, der später etwas auslöst, etwa eine Weckung.
  - Prüfung: critical · Test mit Fehler an jeder Stelle · standard
- [ ] Der Bestand des Nutzers wird übernommen: Weckungen, Verknüpfungen, Lesestand, Favoriten und Reihenfolge sind danach dieselben. Vorher liegt eine Sicherung daneben; umgeschaltet wird erst mit seinem Ja.
  - Prüfung: critical · Probe an einer Kopie · standard
- [ ] Erlaubnisse werden beim Umzug nie weiter als vorher; fehlt oder bricht ein Eintrag, gilt keine Erlaubnis.
  - Prüfung: critical · Test und unabhängige Prüfung · standard

## Nicht dabei

Alte Bestände, die es schon auf `main` gibt, außer sie hängen am Löschen eines Chats. Sie folgen dem Plan Persistenz.

## Comments

- 29.12.2026, Projektleitung: Beauftragt, vor dem Merge von #372.
- 29.12.2026, Projektleitung: **Der Entwurf des Architekten liegt vor und gilt,** Wortlaut im Kanal: `20261229T101531-architekt-…` (Bestände), `20261229T101553-architekt-…` (Löschen), `20261229T101949-architekt-…` (Text für die neue ADR, vorgesehene Nummer 67), Ergänzungen in `20261229T101656-leitung-…` und `20261229T102035-leitung-…`.
  - **Zuordnung:** In die Chat-Datei kommen nur `native-owner-options` und `native-allowed-by` (mit 375). Eigene Dateien bleiben `held-messages`, `chat-wakes`, `chat-links`, `board-sessions`. Favorit, Gelesen, Gruppe und Reihenfolge werden **eine Datei `chat-list.json`**; jeder Teil wird für sich gelesen, die alten Dateien bleiben liegen.
  - **Löschen, erst festhalten:** (1) prüfen wie heute, (2) Kennung unter `loeschen` sichern, ab da gilt der Chat als gelöscht, (3) Auslöser stoppen, (4) alte Datei, dann Ende und Chat, (5) übrige Bestände und Anbieter, (6) Vermerk entfernen. Bricht es ab, macht der nächste Start bei 3 weiter, bevor Wecken, Nachrichten und Automationen beginnen. Jeder Schritt darf doppelt laufen.
  - **Nichts startet unter einer gelöschten Kennung,** auch keine Zustellung, die schon unterwegs war; Test mit angehaltener Zustellung.
  - **Fehlt ist nicht gelöscht.** Ein Löschweg für Chat, „Ordner vergessen“ und gescheiterte Starts. Bloß aufgelistete Sessions behalten ihre Einträge.
  - **Löschregel je Bestand,** zusammen mit der Beschreibung aus 381 in einer Tabelle; „bleibt, weil …“ ist erlaubt. Auch `started-from`, `automatic-sessions`, `agent-sessions`, `direct-aliases`, `session-accounts`, `epic-sessions`, `review-chat-links`, `native-automations`, das Register, der Ollama-Kontext und die Arbeitskontexte brauchen eine Zeile.
  - **Arbeitskontexte:** Erlaubnisse einer gelöschten Session widerrufen (`revoked`), nicht nur die Zeile löschen; eine Transaktion, Test mit älterer Datenbank.
  - **Die neue ADR** (vorgesehene Nummer 67) kommt als Entwurf in #372; annehmen kann es nur der Nutzer.
  - **Reihenfolge im Ticket:** Löschweg und Löschregeln zuerst, `chat-list.json` danach. Ob `chat-links` und `board-sessions` dieselbe Beziehung doppelt halten, ist eine eigene Frage nach dem Merge.
- 29.12.2026, Projektleitung: Aus dem Kanal übernommen: `interactions.json` gehört in die Tabelle der Bestände. Wird ein Chat gelöscht, schließen seine offenen Fragen, ihre Entwürfe gehen, unzugestellte Antworten verfallen. Wie lange veröffentlichte Seiten bleiben, regeln weiter 255 und 256; bitte dort abgleichen. Der Entwurf der ADR kommt als Datei mit dem Push zu diesem Ticket.
- 29.12.2026, Projektleitung: **Rückweg auf Beta 9, zwei Bedingungen (Architekt, Produkt):** Vor dem Umzug schreibt Minimap nichts in die alte Chat-Datei, auch nicht beim Lesen oder Aufräumen. Löscht der Nutzer später einen Chat, verschwindet dort nur dieser Eintrag; alle anderen bleiben Zeichen für Zeichen, ohne neue Felder wie `allowsAll` oder `contextUsage.current`. Gilt auch für den gemeinsamen Löschweg; `native-owner-options.json` und `session-register.json` gehören in dieselbe Probe.
- 29.12.2026, Umsetzung: **Entwurf, wie er gebaut ist** (`halt/372-382`, noch nicht gepusht). Die Regel je Bestand steht im Code neben seiner übrigen Beschreibung (`src/main/ports/app-data-stores.ts`, Feld `chat`); eine neue Datei ohne diese Angabe ist ein Typfehler, eine mit „geht mit dem Chat“ ohne Aufräumschritt auch.

  | Bestand | Gehört zu | Schlüssel | Beim Löschen des Chats | Warum eine eigene Datei |
  | --- | --- | --- | --- | --- |
  | `native-chats/` (alt: `native-sessions` mit Ende) | Chat | Kennung | geht | der Chat selbst |
  | `native-owner-options`, `native-allowed-by` | Chat | Kennung | nur dieser Eintrag geht | alt; neue Angaben stehen in der Chat-Datei |
  | `held-messages`, `chat-wakes` | Chat | Kennung | geht zuerst, denn es löst etwas aus | ein anderes Modul schreibt sie, auch zu Sessions, die nur aufgelistet sind |
  | `native-automations` | Chat | Kennung der Automation | geht zuerst | läuft nach eigenem Zeitplan und wird für sich gelesen |
  | `chat-links`, `board-sessions` | Chat und Ziel | Kennung, Projekt | geht | gilt auch für Sessions ohne Chat-Datei |
  | Favorit, Gelesen, Gruppe, Reihenfolge | Chat, Reihenfolge und Gruppen dem Profil | Kennung, Zeile der Liste | geht; die Gruppe selbst bleibt | gilt auch für aufgelistete Sessions; steht in `chat-list.json` |
  | `studio-tool` | Chat | Kennung | geht | gehört der Erweiterung |
  | `interactions` | Chat | Seite | Offenes, Entwürfe und unzugestellte Antworten gehen sofort, Erledigtes nach 30 Tagen (255, 256) | gehört der Erweiterung |
  | `session-register` | Session | Kennung | geht (`forget`) | gemeinsam mit dem Autopiloten |
  | Arbeitskontexte (SQLite) | Projekt | Session | Verknüpfungen, Quellen, Übergaben und offene Vorschläge gehen, Freigaben gelten als widerrufen | Fakten behalten ihre Herkunft (ADR 0027) |
  | Ollama-Kontext | Anbieter | Gespräch | geht (`forget`) | gehört dem Anbieter |
  | `started-from`, `automatic-sessions`, `agent-sessions`, `epic-sessions`, `direct-aliases`, `session-accounts` | Session | Kennung | bleibt | begrenzte Listen, nennen nur die Herkunft und lösen nichts aus |
  | `assignments`, `independent-reviews`, `review-chat-links`, Läufe und Entscheidungen von Workflow und Autopilot, `studio`, `studio-handoffs` | Arbeit | Lauf oder Datei | bleibt | belegt Arbeit, die auch ohne den Chat gilt |
  | Anordnung der Fenster, rechte Leiste, Ablagen | Profil | Projekt | bleibt | eine Ansicht des Nutzers; an der Stelle steht, dass es den Chat nicht mehr gibt |
  | `session-server-files`, `interaction-sessions` | Terminal | Kennung | bleibt | nur Sessions im Terminal, endet mit ihnen |

  **Stellen, die etwas ändern, weil ein Chat fehlt.** Durchgesehen sind `sessions`, `device-sessions`, `app` und die Ablagen der App-Daten:
  - Automationen: löschten sich, wenn ihr Chat nicht zu finden war, also auch bei einem beschädigten. Jetzt warten sie; mit einem gelöschten Chat gehen sie im Löschweg.
  - Nachrichten an einen anderen Chat: gelten als gescheitert, wenn der Empfänger fehlt oder beendet ist. Ein beschädigter zählt als vorhanden; dann warten sie. Bleibt so.
  - Reihenfolge der Chats: vergisst über 2.000 Plätzen die untersten von Sessions, die es gerade nicht gibt. Bleibt so, es ist nur eine Grenze.

  **Offene Frage für nach dem Merge:** Halten `chat-links` und `board-sessions` dieselbe Beziehung doppelt, und ließe sich eine aus der anderen ableiten?
- 29.12.2026, Umsetzung: Die drei übrigen und die zwei neuen P3 der Cloud zu 375 sind auf `halt/372-382` behoben, mit Tests: Beim Abgleich gilt der engere Zugriff; ein Hinweis übersteht einen Abbruch des Abgleichs; „workspace“ und der Zugriff eines laufenden Auftrags zählen beim Zurückholen wie „full“; Tests zur ältesten Kopie beim Rückweg, zum echten Weiterarbeiten in der älteren App und zum Start von Minimap mitten im Rückweg.
- 29.12.2026, Umsetzung: **`chat-list.json` ist gebaut,** als eigener Commit nach dem Löschweg, noch nicht gepusht. Form: `{ format, since, groups, order, sessions: { <Zeile>: { favorite, group, read } } }`; die Namen sind englisch wie in den übrigen Dateien, sonst der Entwurf des Architekten. Getestet: Die vier alten Dateien gehen einmal hinein und bleiben unverändert; ist eine kaputt, kommen die anderen drei; ist eine gerade nicht zu lesen, wartet die ganze Übernahme. Eine neuere Form wird nicht überschrieben. Ein gelöschter Chat verschwindet auch aus den vier alten. **Beim Zurückgehen** auf eine ältere Fassung gilt dort wieder der Stand von vor der Übernahme.
- **Zum Kriterium „eine Form“:** `held-messages`, `chat-wakes`, `chat-links` und `board-sessions` habe ich nicht umgebaut. Sie nennen oben nur Kennungen (bei `board-sessions` Projekte), daneben steht nur `version`, die der Adapter in jede Datei schreibt und beim Lesen prüft. Ein Test hält das fest. **Bitte bestätigen,** dass `version` hier als Formatnummer zählt.
- 29.12.2026, Projektleitung: **Bestätigt:** Bei `held-messages`, `chat-wakes`, `chat-links` und `board-sessions` zählt `version` als Formatnummer. Das Kriterium gilt für neue Dateien; ein Umbau der vier brächte dem Nutzer nichts und wäre ein weiterer Umzug.
- 29.12.2026, Umsetzung: **Reste nach einem Absturz** (P3 von Architekt und Cloud) gehören jetzt zum jeweiligen Schreibweg, gebaut, Tests stehen noch aus.
  - Private Dateien (`private-file.ts`): Schreiben entfernt eigene Entwürfe, die älter als eine Stunde sind; Löschen entfernt die Datei samt allen Entwürfen, auch `.part` älterer Fassungen. Der Modellkontext von Ollama und die Aufnahmen löschen jetzt so.
  - Bestände (`json-file.ts`): Vor dem ersten Schreiben nach dem Start gehen im Ordner die Entwürfe beendeter Prozesse, auch von `secrets.json` und den wartenden Nachrichten.
  - Sicherung des Inbox-Journals: Sie nimmt alte Entwürfe mit. Die Entwürfe in `inbox-host.ts` halten nur Kennungen und Prüfsummen, keinen Text; sie bleiben, wie sie sind.
  - Die Löschregel je Session steht wie gewünscht in `app-data-stores.ts` (`chat`) und ist dort für jeden Bestand Pflicht, nicht nur für die mit `grows: 'sessions'`. Eine dritte Tabelle gibt es nicht.
- 29.12.2026, Umsetzung: **Probe an einer Kopie des echten Bestands** (27 Chats, danach gelöscht; ausgegeben wurden nur Zahlen):
  - Übernahme in `chat-list.json`: Favoriten 1 von 1, Gelesen 9 von 9, Beginn und Reihenfolge (21) gleich, die alten Dateien unverändert.
  - Zwei Chats gelöscht: Im alten Bestand sind alle 25 übrigen Zeichen für Zeichen gleich, ebenso alle übrigen Einträge in Register (85), Weckungen (4), Verknüpfungen (6), wartenden Nachrichten (1), Wahl (8) und Erlaubnis (1). Nach neuem Start sind es 25 Chats.
  - Die gelöschten Kennungen stehen danach nur noch im Löschvermerk und als Herkunft in Chats, die aus ihnen entstanden. `interactions.json` räumt die Erweiterung auf; das prüfte die Probe nicht, dafür gibt es eigene Tests.
  - Nicht geprüft: das Umschalten am Server. Es braucht das Ja des Nutzers; bis dahin bleibt das Kriterium offen.
- 29.12.2026, Umsetzung: **Unabhängige Prüfung des Löschwegs** (ein eigener Prüfer, nur gelesen): kein Verlust an lebenden Chats, vier Funde behoben, mit Tests:
  - **Rechte beim Rückweg (P2):** Die Wahl des Nutzers (`native-owner-options`, `native-allowed-by`) ging vor dem Chat im alten Bestand. Brach es dazwischen ab, hätte eine ältere App den Chat mit dem weiteren Zugriff des letzten Laufs gezeigt. Jetzt gehen beide erst danach. Der Hinweis zum Weg zu Beta 9 nennt jetzt, dass Gelöschtes dort wieder dasteht und der Zugriff zu prüfen ist.
  - **P3:** Das Register meldete „weg“, obwohl es gerade nicht zu lesen war. Eine kaputte alte Datei hielt den Löschvermerk für immer offen. Dass kaputte Dateien und ihre Kopien (`….corrupt-<Zeit>`) liegen bleiben, steht jetzt in der Löschregel und in der ADR.
  - **Bleibt als bekannte Grenze (P3):** Die zwei alten Dateien werden nacheinander ersetzt. Endet Minimap genau dazwischen, fehlen einer älteren App die letzten Minuten der übrigen Chats; die neue verliert nichts.
- 29.12.2026, Umsetzung: Die drei P3 der Cloud zu 381 sind mit in diesem Stand: Regel zu den Schreibwegen, Zugangscode nach einer Zahl in der Zeile davor, Dateinamen in Aufzeichnungen.
- 29.12.2026, Umsetzung: **Die Prüfliste der Cloud zu `8def87ec13` ist behoben,** mit Tests:
  - **P2:** Ein nie geschlossener Bericht eines gelöschten Chats geht nach höchstens 30 Tagen, auch mit der Vorgabe. `chats:zurueck` nimmt Gelöschtes auch aus den Kopien früherer Läufe und nennt eine, bei der das nicht gelingt.
  - **P3:** Reste von Chats, die `dd7ac0669f` löschte, räumt der erste Start einmal nach. Eine kaputte Datei hält den Vermerk nicht mehr offen. Eine Kennung gilt erst wieder, wenn vom gelöschten Chat nichts mehr daliegt. Ist `chat-list.json` kaputt, gelten die vier alten Dateien, und Minimap sagt es. Alte Entwürfe der Inbox-Sicherung gehen mit der nächsten Sicherung. Das Neulesen eines Projekts vergisst nicht mehr die Zeiten der anderen.
  - **Nachgelesen:** Ollama ist beim Aufräumen immer bekannt, auch abgeschaltet (`host-parts.ts` trägt es fest ein). Studio-Aufträge halten nur die Kennung. Die Kopien vor einem Update gehen von selbst, sobald drei jüngere da sind; dasselbe gilt für die Kopien gescheiterter Updates.
  - **Bekannte Grenzen:** Favoriten und Reihenfolge, die der Nutzer nach dem Rückweg in der älteren Fassung ändert, übernimmt die neue später nicht. Der Regeltest zu den Schreibwegen bemerkt einen umbenannten Import (`import * as files`) nicht.
- 29.12.2026, Projektleitung: Der Nutzer hat ADR 0067 angenommen („accepted“). `01d77b4350` ist ganz grün, auch Windows, und von der Cloud frei.
