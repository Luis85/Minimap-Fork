# 57: Host-Dienste: Mechanismus mit `files` und `log`, Pilot `canvas`

**What to build:** Eine Kern-Erweiterung nennt in ihren Daten die Host-Dienste, die sie braucht (`services`), und der Host reicht ihrem Haupt-Teil genau diese. Das Ticket baut den Mechanismus, den Anfragekontext und die Dienste `files` und `log` und stellt `canvas` als erste Erweiterung um.

**Type:** task

**Blocked by:** 56, workflow-board/68, 63, agenten-zugriff/54, agenten-zugriff/48

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 97, 137, 138, 140, 161, 163, 191, 210, 212, 217, 237

**Anforderungen:** A10

Einträge, die dieses Ticket entfernt (5 von 122 in `tests/lint/core-glieder-erlaubt.ts`, Stand dieses Branches): `canvas`: `files`, `images`, `registry`, `scopes`, `log`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md). Vor dem Bau wird gegen `main` neu gezählt; ein Eintrag ohne Ziel hält das Ticket an (E209). `images` geht in `files.imageUrl` auf. Signaturen von `call`, `request` und dem Kontext ohne Anfrage: Abschnitt 3 der Einordnung; die Namen dort sind Vorschläge (V18 der Einordnung, der Strom über `call` V15), das Verhalten ist entschieden (E210, E217). Nach Befund 16 der dritten Prüfung ist das frühere Kriterium 2 geteilt: Kriterium 2 trägt den Kontext, Kriterium 3 den Aufruf; Probe „Entfernen“ und Verhalten im Fenster stehen dafür zusammen in Kriterium 7. Die Methoden, die die Sperre für Anlegen, Löschen, Worktrees und gewählte Ordner treffen, kommen mit 67 und 66. Die Seite der Nutzer-Erweiterungen (Manifest, Vertrauensfrage, Typenpaket) baut 74. kern-und-ports/09 (`claimReplace` hinter `update`) kann davor oder danach kommen, weil der Dienst die Typen des Ports durchreicht.

**Wartet auf die dritte Prüfung des Entwurfs:** zweiter [Bericht](../../architecture/research/einordnung/m-zweite-pruefung-host-dienste.md), Befunde N1 bis N21. Die dritte Fassung der [Einordnung](../../architecture/research/einordnung/e-host-dienste.md) arbeitet sie und die Entscheidungen E209 bis E218 ein; die Kriterien folgen ihr. Die dritte Prüfung vom 25. Dezember 2026 hat die dritte Fassung nicht bestanden: kein P0, drei P1 ([Bericht](../../architecture/research/einordnung/o-dritte-pruefung-host-dienste.md)). Die Antworten des Nutzers stehen in E225 bis E233 und sind in der vierten Fassung eingearbeitet. Die schmale Nachprüfung gegen die drei P1 ist bestanden; das Ticket ist freigegeben (E230).

## Abnahmekriterien

- [ ] Eine Kern-Erweiterung nennt ihre Dienste unter `services` in ihren Daten; ihr Haupt-Teil bekommt genau diese, ein nicht angeforderter Dienst ist nicht erreichbar.
  - Prüfung: critical · Typtest und Test mit einer Erweiterung unter `fixtures/`: genannter Dienst vorhanden, nicht genannter fehlt · manual
- [ ] Jeder Handler bekommt den Anfragekontext vom Host: `caller`, `environment`, `page`, `scope`, `request`, `current()` und `call`; Ordner und Bereich des Aufrufers sind kein Dienst (E137). `current()` antwortet mit nein, sobald der Aufrufer eine andere Umgebung zeigt oder seine Seite geschlossen, im Laden oder abgestürzt ist; `page` ist `null`, wenn der Aufrufer kein Fenster ist, `environment`, wenn er keine Umgebung hat (E217). `request.signal` endet mit der Antwort des Handlers.
  - Prüfung: critical · Test mit zwei Fenstern und zwei Umgebungen; Test: Umgebung während eines `await` wechseln; Test mit einem Aufrufer ohne Fenster und einem ohne Umgebung; Test: Die Anfrage endet, ihr Signal endet · manual
- [ ] `call(operation, input, { signal })` ruft eine Operation des Katalogs durchs Tor und antwortet mit ihrem Wert, einem ihrer Gründe oder einem Grund des Tors: im Handler mit dem Aufrufer der Anfrage, in Arbeit ohne Anfrage aus einem eigenen Kontext als `plugin` mit der Umgebung je Aufruf (E161, E210, E217). Für eine Operation der Art Strom liefert `call` Momentaufnahme und Änderungen, bis das Signal endet (Vorschlag V15 der Einordnung).
  - Prüfung: critical · Test: `call` aus einem Handler und aus einem Takt kommt mit dem erwarteten Aufrufer am Tor an; Test: `call` auf einen Strom liefert Momentaufnahme und Änderung und endet mit dem Signal · manual
- [ ] Eine Kern-Erweiterung nennt ihre eigenen Ports in ihren Daten unter `ports`, neben `services` und `calls`; ihr Haupt-Teil bekommt sie als `context.ports`. Ein Port, der im Umbau neu entsteht, hängt von Anfang an dort und ist kein Glied von `core`; die sieben Einträge `ports.*` der Liste ziehen erst in 93 um.
  - Prüfung: standard · Typtest; Test mit einer Erweiterung unter `fixtures/`, die einen eigenen Port nennt; Regeltest: Ein Port an `context.ports` zählt nicht als Glied · manual
- [ ] `files` liest, schreibt mit erwarteter Fassung (`update` mit `expect`), beobachtet (`watch`) und stellt Bildadressen aus (`imageUrl`), und zwar nur in einer Wurzel vom Typ `Root`, die der Host ausgestellt hat (Abschnitt 3 der Einordnung). In diesem Ticket ist das die Umgebung des Aufrufers. Die Sperre gilt am Dienst für jede Kern-Erweiterung (E163, E191). Sie ist eine Funktion in `src/shared/extension-api/guards.ts`, die auch die Dateioperationen des Katalogs rufen (E212), mit den Regeln der Tabelle „Die Sperre für die neuen Methoden“ der Einordnung: Ein gesperrter Ordnername sperrt an jeder Stelle des Pfads, auch als letztes Glied; geprüft werden der genannte Eintrag und sein aufgelöstes Ziel; der Pfad zählt relativ zur Wurzel, bei einer gewählten Datei ihr Name; ein rekursives Löschen über einem gesperrten Pfad wird abgewiesen. Dazu gelten die drei Zeilen der Tabelle aus der dritten Prüfung (E237).
  - Prüfung: critical · Test: Ein Pfad außerhalb der Wurzel, eine selbst gebaute Wurzel und ein gesperrter Pfad antworten je mit einem geschlossenen Grund; Unit-Test der Funktion je Zeile der Tabelle; Test am Dienst: `update` auf einen Link, der in einen gesperrten Ordner zeigt · manual
- [ ] `files` nennt die Typen des Ports `EnvironmentFiles` und kopiert sie nicht; `log` schreibt einen Fehler mit Vorgang und Kennung der Erweiterung ins Protokoll.
  - Prüfung: standard · Typecheck; Test von `log` mit dem Fake des Ports · manual
- [ ] `canvas` hält keinen Eintrag der Erlaubnisliste mehr und bekommt kein `core`; die Probe „Entfernen“ läuft für `canvas`, und das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` mit fünf Einträgen weniger; Probe „Entfernen“ für `canvas`; betroffene E2E-Journeys · manual
- [ ] `docs/howto/neue-kern-erweiterung.md` und `docs/architecture.md` beschreiben `services` und den Anfragekontext.
  - Prüfung: standard · Dokumente im Diff · manual

## Comments

- 2026-12-25 (Pull Request #79, E209): Die Whiteboards geben `canvas` zwei weitere Einträge der Liste, `ports.whiteboardProfile` und `appFiles`. Ziele: [Einordnung](../../architecture/research/einordnung/e-host-dienste.md), „Stand nach #79“ (Vorschlag V24). Beide fallen nicht hier: Der Dienst `appFiles` kommt erst mit 66, der eigene Port bleibt bis 93 in der Liste. Das Kriterium „`canvas` hält keinen Eintrag der Erlaubnisliste mehr“ ist damit hier nicht erreichbar; es braucht vor dem Bau eine neue Fassung (fünf Einträge fallen, zwei bleiben).
