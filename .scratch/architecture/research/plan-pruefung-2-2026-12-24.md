# Zweite Prüfung des Plans „Zielarchitektur“ (24. Dezember 2026)

Zweite unabhängige Prüfung von [zielarchitektur.md](../specs/zielarchitektur.md) auf dem Commit `3f1f9aa6e`, nach den Runden 8 bis 10 des Grillings (E64 bis E94). Je Modus ein frischer, nur lesender Agent ohne Kenntnis der Begründungen des Autors; die Berichte stehen unverändert, die Zeilennummern gelten für diesen Commit. Die erste Prüfung steht in [plan-pruefung-2026-12-24.md](plan-pruefung-2026-12-24.md). Die Entscheidung über die Gates trifft der Nutzer.

## Modus „problem“ (G1, G2)

Empfehlung: nicht erfüllt — G1 und G2: Das Problem ist nach eigener Aussage Annahme ohne Beobachtung (`gates.md` Z. 3: Belege, nicht Zustimmung), und Hypothese und Ziel decken nur Kern und Katalog, während der ganze Umbau geschnitten wird; das automatische Kriterium ist für beide erfüllt.

| # | Stufe | Stelle | Befund | Folge | Klärt sich durch |
| --- | --- | --- | --- | --- | --- |
| 1 | P0 (G1, G2) | Umfang Z. 35: „Geschnitten wird der ganze Umbau (E62)“ | Agent-Runtime (A16, A18–A22, A27), Einstellungen (A14, A15) und Projekt-Kit (A13) stehen weder im Problem noch in Hypothese oder Ziel. | Schritte 5 bis 7 und 11 bekommen Tickets ohne Problem und ohne widerlegbaren Nutzen. | Je Teil Problemzeile und Zielwert, oder eigener Plan. |
| 2 | P0 (G1) | Problem Z. 9: „ein beobachteter Störfall … liegt keinem zugrunde“ | Behauptet, nicht beobachtet. Die „Situation“ ist der Sollzustand („soll ohne Fenster laufen“); kein Fall, in dem Nutzer oder Agent scheiterte. | G1 ruht auf Zustimmung. | Ein beobachteter Fall je Punkt, oder die Entscheidung des Nutzers, G1 als Annahme zu tragen. |
| 3 | P1 | Hypothese Z. 19: „nach dem ersten Bereich im Katalog (Board) … Session starten … allein über die CLI“ | Der Plan nennt keine Operation dafür. Start gehört dem Session-Kern (E75, Schritt 4; E76); Z. 262: Session-Handler setzen ein Fenster voraus. Starten verlangt `control` (A11), das nur ein Mensch erteilt (E85), also ist „allein“ unbestimmt. | Ob der Test nach Schritt 3 läuft, ist offen; das Inkrement widerlegt dann nichts. | Die drei Operationen benennen, oder Schritt 4 ins Inkrement; wer im E2E `control` erteilt. |
| 4 | P1 | Ziel Z. 27–31: „unbekannt und wird nicht gemessen“ | Alle drei Werte zählen Geliefertes oder Code. Wert 1 ist der Hypothesentest; „0 oder eine begründete Restliste“ ist nicht verfehlbar; kein Messdatum. Wert 2 teilt Anwendungsfälle (`view.*`) durch Fenstereinträge, dazu 67 unklare. | G11 stellt nur „gebaut“ fest. | Ein Wert beim Nutzer mit Datum; Zielzahl; Obergrenze der Restliste. |
| 5 | P1 | Hypothese Z. 19: „eigenen Code je Gesicht“ | Drei Operationen nach ADR 0034 plus `minimap serve` bestünden den Test ebenso. Die zweite Bedingung hat keinen Messwert; CLI und MCP entstehen heute schon aus einem Eintrag (ADR 0034, Z. 14). Keine kleinere Lösung erwogen. | Bestehen bestätigt nicht „alles in den Katalog“. | Kriterium, das beide Wege trennt; Stoppkriterium für die Folgeschritte. |
| 6 | P1 | Kopf Z. 3; Spalte „Löst ab“ | Gegenbelege fehlen: Das Soll-Ist sagt „Die Schichten halten“ und setzt „App-Daten absichern“ zuerst; „Löst ab“ nennt für ADR 0024, 0030, 0034 keinen entfallenen Grund; `PRODUCT.md` Z. 56: „nothing writes into a session“. | Tage alte Entscheidungen kippen ohne Beobachtung; das Produktversprechen widerspricht A11. | Je abgelöstem ADR: welcher Grund entfällt. |
| 7 | P1 | Umfang Z. 35: „erster Bereich von Schritt 5“ | Board ist Schritt 3 (Z. 759). Schritt 1 fehlt, obwohl das Board nur als Ereignis `snapshot` kommt (Z. 493). Board: 84 fachliche Einträge; der Test braucht drei. | Inkrement weder abgegrenzt noch das kleinste. | Schritte und Operationen benennen. |
| 8 | P2 | Kopf; E19, E32, E46, E62, E64 | `Profil:` fehlt; alte Schrittnummern („alle acht Schritte“). | Falsche Verweise. | Angleichen. |

**Befunde der ersten Prüfung**

1. teilweise – Hypothese da, Test unbestimmt (Befund 3).
2. teilweise – Ausgang und Ziel da, aber Lieferung.
3. teilweise – „Annahme“ benannt, kein Fall.
4. offen – kein Bezug zu Hotzones.
5. teilweise – A13 hat Schritt 11, Problemzeilen fehlen.
6. teilweise – Umfang da, geschnitten wird alles.
7. offen – „Löst ab“ nennt keinen entfallenen Grund.
8. beantwortet – E81 entscheidet.
9. beantwortet – Problem berichtigt.
10. teilweise – Gates-Tabelle da, `Profil:` fehlt.

**Offene Fragen**

- Welche Aufgabe scheiterte zuletzt am fehlenden Katalog oder Kern ohne Fenster?
- Welche Operation startet nach Schritt 3 eine Session ohne Fenster? (Der Board-Vertrag kennt nur Nebenwirkungen: `ticketSession`, `startSession` bei `workflow.create-feature`.)
- Welches Ergebnis des Inkrements stoppt die Schritte 4 bis 11?
- Gilt „App-Daten absichern“ vor diesem Umbau?

**Geprüft ohne Befund**

- `wertstrom:spur`: Problem, Hypothese, Ziel vorhanden; es meldet G1 bis G4 „nicht erfüllt“ (alte Zeilen) und 15 Muss ohne Ticket (G6, nicht dieser Modus).
- 3 Operationen (`src/shared/agent-api/catalog.ts`), 122 Sonderrechte, 371 Commits; die Summen 548, 72, 67 und 695 stimmen.
- Die Problempunkte zu ADR 0030 und 0034 treffen zu.
- Nicht nachgeprüft, also unbelegt: 682 Einträge, „fünf Türen, vier Auth-Modelle“, „kein Haupt-Teil nutzt API v1“.

## Modus „loesung“ (G4)

Empfehlung: nicht erfüllt — Drei P0: A27 ist ein Muss ohne Schritt, das Aufrufermodell baut kein Schritt, und die Hypothese lässt sich nach Schritt 3 nicht prüfen.

| # | Stufe | Stelle | Befund | Folge | Klärt sich durch |
| --- | --- | --- | --- | --- | --- |
| 1 | P0 | A27; „Reihenfolge“; E46; Tabelle „Anforderungen ohne Ticket“ | A27 (muss) steht in keinem Schritt und fehlt in der Tabelle. A21 ist dort den Schritten 5 und 7 zugeordnet, aber keiner der sechs Teile aus E46 trägt Werkzeuge; ihre Schnittstelle steht unter „Offen“. | Muss ohne Ticket (G6). | Teil und Schritt nennen, oder aus dem Schnitt nehmen. |
| 2 | P0 | Schritt 10 „hängt an … das Aufrufermodell (E71)“; E84 bis E88; A3, A23 | Kein Schritt liefert `owner`, `device`, `plugin`, die Abweisung nach A23, das Journal (E84) und die Rückfrage (E85). agenten-zugriff/31 bis 37 auch nicht (Kommentar in 35), PR #351 auch nicht. | Schritte 3, 6, 8, 10 hängen an Ungebautem; das Fenster ruft nicht durchs Tor. | Eigener Schritt vor 3. |
| 3 | P0 | Hypothese (E65); E67; E76 | „Session starten“ kommt laut E76 erst mit dem Session-Kern (Schritt 4). „Allein über die CLI“ gibt es `control` für „Ticket anlegen“ nur über die Rückfrage („Offen“, kein Ticket). „Status lesen“ ist mehrdeutig. | Das Inkrement aus 2 und 3 prüft die Hypothese nicht. | Folge ändern oder Inkrement erweitern. |
| 4 | P1 | Schritt 2; agenten-zugriff/32 | Vor A25 und E80 geschrieben: Strg+C beendet immer (A25: wie `stop`), kein `--folder`, A25 und A26 ungenannt. | Alter Stand wird gebaut. | Tickets angleichen. |
| 5 | P1 | E73 gegen E17; „Prozess und Headless“; Session-Kern, Operationen | E73 startet den Kern „bei Bedarf“, E17 (nicht unter „Geändert sind“) verbietet Selbststart; der Abschnitt sagt noch „Sperre je Ordner bleibt … Offen“. `read`, `start`, `end` auf Terminals sind gegen E92 ungeklärt. | Zwei Umsetzungen von Schritt 4. | Entscheidung; Abschnitt angleichen. |
| 6 | P1 | Schritt 5, Teil 2; „Offen“ (E43, E89); Codex-Tabelle, Zeile 3, gegen A25 | Teil 2 braucht Ablage der Aktivierung und Schema des Agenten-Ordners, beide offen. Zeile 3: „Ablehnen, wenn kein Client antworten kann“; A25: „bleibt offen“. | Teil 2 und `sessions.answer` nicht schneidbar. | Zwei Entscheidungen. |
| 7 | P1 | „Reihenfolge“, Spalte „Hängt an“ | Teil 3 (Schritt 7) braucht Inbox-Operationen aus 8. Schritt 6 braucht Ströme (1). Schritt 9 braucht 3 bis 6, und die Host-Dienste sind „Vorschlag bis G5“. | Tickets warten auf Späteres. | Spalte berichtigen. |
| 8 | P1 | E76; Zählung; Ziel, Wert 2 | Erweiterungen, MCP und Agenten-API, App, Übrige (58 fachliche Einträge) und Prompts haben keinen Bereich. | „Alle fachlichen“ unerreichbar. | E76 ergänzen. |
| 9 | P1 | Schritt 10; A11 gegen E91 | Ob die Kopplung für Prompts reicht, ist offen; A11 verlangt `control`. | Feste Liste nicht schreibbar. | Entscheidung des Nutzers. |
| 10 | P1 | „Projekt-Kit“ gegen E68; Schritt 11 | „Ein Katalog, zwei Ausführungsorte“, `needsCore` und „dieselben“ Handler verlangen Schritte 1 und 3; Schritt 11 hängt an „–“. | Zwei Implementierungen. | Abschnitt angleichen. |
| 11 | P1 | „Einstellungen“ gegen E82, E88 | `profile`/`environment` gegen `app`/`folder`; „genau eine Ablage“ gegen `.minimap/extension-settings/`. `settings.set` mit `control` auf `app` wirkt profilweit; das darf nur `owner`. | Schritt 6 mehrdeutig. | Abschnitt neu fassen. |
| 12 | P2 | „beide offen“; Codex-Tabelle, Zeile 6, gegen E75; E27 gegen E72; „Offen“ gegen A9; E63 | Überholte Stellen. Tastatur, Wort statt Farbe, Kontrast, beide Sprachen fehlen; niemand hat die Aktivierung erprobt. | Autoren lesen Altes. | Streichen; Kriterien im Ticket. |

**Befunde der ersten Prüfung**

1. teilweise: entschieden (E84 bis E92), aber ohne Schritt.
2. beantwortet: E84, E85, Ticket 35 angepasst.
3. teilweise: Schritt 11; der Abschnitt widerspricht E68.
4. beantwortet: E89; die Ablage bleibt offen.
5. beantwortet: E93, A27; aber ohne Schritt.
6. beantwortet: E72.
7. teilweise: siehe Befund 7.
8. teilweise: E73 und Feld `agent`; E17 widerspricht.
9. teilweise: `send` durch E92; `start`, `end` offen.
10. teilweise: gezählt; vier Bereiche fehlen.
11. beantwortet: E90.
12. teilweise: E80 entschieden, kein Ticket.
13. offen: unverändert.

**Schritte**

1. schneidbar.
2. Tickets da; erst angleichen (Befund 4).
3. blockiert: `owner`, Rückfrage, Umgebung ohne Fenster (Befunde 2, 3).
4. blockiert: E73 gegen E17, Operationen auf Terminals (Befund 5).
5. Teil 1 schneidbar; Teil 2 wartet (Befund 6).
6. schneidbar nach Befund 11; der Teil „trägt Rechte“ wartet auf Befund 2.
7. Teile 5 und 6 schneidbar; Teil 3 wartet auf 8, Teil 4 auf „wann der Autopilot je Ordner ein Agent wird“ („Offen“).
8. schneidbar je Bereich, sobald Befund 2 steht; vier Bereiche fehlen.
9. blockiert: Host-Dienste nicht entworfen.
10. blockiert: Frage zu `/prompt`, Art `device`.
11. schneidbar nach Befund 10.

**Offene Fragen**

- Welche Stufe hat `assistant` vor der ersten Aktivierung?
- Wer beantwortet die Rückfrage (E85), wenn `minimap autopilot` den Kern startet?
- Baut ein Schritt HTTP auf Loopback für Skripte (A3), oder nur Remote Control?
- Steht, was nur der Mensch auslöst, im Katalog (A23: das Tor weist ab) oder nicht (A2)?

**Am Code geprüft**

- `src/shared/agent-api/caller.ts`: genau `minimap-agent` und `external`, je mit `environment`; auf `origin/feature/ein-server-minimap` (PR #351) ebenso.
- `src/main/providers/ownership.ts`: Generation als `Symbol`. Ein ausdrücklicher Aufruf in `provider-registry.ts:234`; Vorgabeargumente in `native-sessions.ts:55` und `terminal-ownership.ts:7` erzeugen sonst eigene Instanzen.
- `src/shared/sessions/session-access.ts:498`: `nextAccess` vorhanden.
- `src/shared/settings.ts:320`: `agentApiAccess` je Ordner ohne Frist; `pluginSwitches` (285), `ollamaMcpServers` (339).
- `src/main/adapters/remote-control/index.ts`: `/action` prüft `devices.controls` (103), `/prompt` nicht (118).
- `src/main/app/compose.ts:82` (`environmentPages()`), `:232` (ohne Fenster keine Tür).
- `src/shared/contract/workflow.ts:382`: `startSession` ist nur eine Option von `workflow.create-feature`.
- Neu: Den Bildschirm eines Terminals liefert heute ein Fenster (`src/main/terminal/screen-requests.ts`, `WindowConnection`); `terminal-replay.ts` nennt `@xterm/headless` als nicht eingebaut. `sessions.read` ohne Fenster hängt damit am offenen Punkt.

## Modus „anforderungen“ (G3)

Empfehlung: nicht erfüllt — Ein Muss (A27) hat keinen Schritt, der Widerlegungstest der Hypothese liegt außerhalb des Inkrements, das ihn prüfen soll, und mehrere Muss-Anforderungen widersprechen ihrer Notiz oder dem Abschnitt „Offen“.

| # | Stufe | Stelle | Befund | Folge | Klärt sich durch |
| --- | --- | --- | --- | --- | --- |
| 1 | P0 | A27, A21; E46; Reihenfolge 5, 7; Tabelle „Anforderungen ohne Ticket“ | Werkzeuge mit Code stehen in keinem der sechs Teile und in keinem Schritt; A27 fehlt in der Zuordnung. | Muss ohne Ticket (G6). | Teil benennen oder im Umfang ausschließen. |
| 2 | P0 | Hypothese; Umfang, E67; Schritte 3, 4 | Der Test verlangt „Session starten“. `sessions.start` kommt erst in Schritt 4 und braucht `control`, das `token create` nicht erteilt (E85). Das prüfende Inkrement endet mit Schritt 3. | Nach Schritt 3 per Bauart widerlegt; E67 hat keinen Stopp-Punkt. | Folge oder Inkrement angleichen; „Status“ benennen. |
| 3 | P1 | A23, A3; E13, E87, E88; Schichten („Keiner hat einen Weg am Tor vorbei“); agenten-zugriff/35, Kriterium 4 | „Abschließend“ trägt nicht: E88 sagt „mindestens“, die Zählung nennt `git.revokeSetupApproval`, `sessions.answer` gilt für „alle Gesichter mit `control`“. `token` und `stop` gehen nicht durch das Tor; A3 nennt die Ausnahme nicht. „Terminal von `minimap serve`“ widerspricht E13 (jedes interaktive Terminal). | Ein Agent beantwortet eigene Freigaben; Kriterien widersprechen sich. | Merkmal je Operation; Ausnahme in A3; Freigaben entscheiden. |
| 4 | P1 | A24, A9; E74; „Offen“ | „Besitzer“ ist undefiniert (`owner`, `holder`, `writer.by`). Unterbricht der Nutzer die Session eines Agenten (A12, E42), wäre das `not-owner`. Session-Kern: „`send` in ein Terminal wartet“. „Offen“ führt Übernahme und `holder: 'external'` weiter. | Zwei Register-Tickets. | Falltabelle je Aufruferart; „Offen“ bereinigen. |
| 5 | P1 | A17, A6, A7, A22 | A17 verweist auf eine Tabelle nach Punkten, nicht Verben („soweit der Vertrag“). A6 („im Composer zeigt“) schließt Ein-Turn-Läufe aus. Zustellung aus Workflows: Terminal (E72), „nativ“ (Ist-Stand), Harness (E27). Welche Schlüssel-Anbieter Muss sind, fehlt. A22 („kennt seine Umgebung“) hat kein Minimum, solange E44 Vorschlag ist. | Schritt 5 doppelt schneidbar. | Minimum je Verb und Backend. |
| 6 | P1 | A11; Session-Kern; Einstellungen „Zugang“; E91 | „Schreiben“ undefiniert: `rename` ohne `control`; `settings.set` mit Geltung `app` wirkt profilweit trotz „Erteilung je Ordner“; `/prompt` offen. | Stufe wird geraten. | Stufe je Wirkung und Geltung. |
| 7 | P1 | A1, A2, A4; E76; Zählung | „Den ganzen Katalog“ gegen E19, E80, E87. Erweiterungen (18), MCP und Agenten-API (20), App (10), Übrige (10) haben keinen Schritt; A4 erbt das. | Nicht abnehmbar. | Notiz an A1; Bereiche zuordnen. |
| 8 | P1 | A13; E68; Projekt-Kit | Satz („Datei-Operationen des Katalogs“) gegen Notiz („ohne Tor“). Leseumfang an drei Stellen verschieden. „Hängt an –“ gegen „dieselben Handler“ und `needsCore`. | Verschiedene Kits. | Eine Liste; Abhängigkeit nennen. |
| 9 | P1 | A14, A15, A10 | Geltung `profile`/`environment`, „nie beides“, Werte im Projektordner gegen E82 („dieselbe Datei“). A15 unverändert gegen `settingsSection`. A10 „keine“, Ziel „Restliste“. | Ablage unklar. | Abschnitt an E82 angleichen. |
| 10 | P1 | A25; Codex-Tabelle, Zeile 3; Menge | „Bleibt offen“ gegen „Ablehnen, wenn kein Client antworten kann“. Erzwungenes Ende und geschlossenes Terminal fehlen. Kein Muss für gleichzeitiges Schreiben an Tickets (Schritt 3). | Verlorene Änderungen, hängende Läufe. | Fälle ergänzen. |
| 11 | P2 | A26, A12, A5, A16; E84; E68, E46; „Offen“ | A26: sechs Grenzen in einer Kennung, ohne Messbedingung und Kosten; Sicherung bei Migration nur „soll“. A12: Regeln vor dem Prompt offen. A5, A16 nennen weiter die Lösung. Journal der Erteilungen ohne Kennung. Schrittnummern und „Offen“ (Grenzen aus A27) veraltet. | Falsche Verweise. | Teilen, nachziehen. |

**Befunde der ersten Prüfung** (am alten Befund gemessen; Neues steht oben)

1. beantwortet – Abschnitte und Gates-Tabelle stehen.
2. beantwortet – Schritt 11, nur lesend.
3. teilweise – gezählt; 67 unklar.
4. teilweise – A23 nicht abschließend.
5. beantwortet – A24 mit Fällen und Gründen.
6. teilweise – ungeteilt, „Schreiben“ undefiniert.
7. teilweise – Wege entschieden; A17 ohne Minimum.
8. teilweise – vor dem Prompt offen.
9. beantwortet – kein zweiter Bestand.
10. beantwortet – A27 als Muss.
11. beantwortet – A25 nennt alle vier Fälle.
12. teilweise – Kosten fehlen.
13. teilweise – E80, E84, E90, Ströme, `stability` fehlen.
14. teilweise – Abschnitt, A15 nicht angeglichen.
15. teilweise – A5, A16 unverändert.

**Offene Fragen**

- Darf ein Aufrufer mit `control` Freigaben beantworten, auch die der eigenen Session?
- Welcher Teil aus E46 liefert weitere Agenten und einen Agenten nur mit Mini-Brain (A16)?
- Gilt A1 unter Linux als Muss, wenn agenten-zugriff/36 scheitert (E20)?

**Geprüft ohne Befund**

- Rang und Quelle an A1 bis A27.
- A8 gegen E72 und E92; A18 bis A20 gegen E37 bis E40, E49, E50, E90.
- Für die P0 selbst geöffnet: Plan, `docs/wertstrom/gates.md`, agenten-zugriff/35.
