# 57: Host-Dienste: Mechanismus mit `files` und `log`, Pilot `canvas`

**What to build:** Eine Kern-Erweiterung nennt in ihren Daten die Host-Dienste, die sie braucht (`services`), und der Host reicht ihrem Haupt-Teil genau diese. Das Ticket baut den Mechanismus, den Anfragekontext und die Dienste `files` und `log` und stellt `canvas` als erste Erweiterung um.

**Type:** task

**Blocked by:** 56, workflow-board/68, 63, agenten-zugriff/54, agenten-zugriff/48

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 97, 137, 138, 140, 161, 163

**Anforderungen:** A10

Einträge, die dieses Ticket entfernt (5 von 122 in `tests/lint/core-glieder-erlaubt.ts`): `canvas`: `files`, `images`, `registry`, `scopes`, `log`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md). `images` geht in `files.imageUrl` auf. Die Seite der Nutzer-Erweiterungen (Manifest, Vertrauensfrage, Typenpaket) baut 74. kern-und-ports/09 (`claimReplace` hinter `update`) kann davor oder danach kommen, weil der Dienst die Typen des Ports durchreicht.

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] Eine Kern-Erweiterung nennt ihre Dienste unter `services` in ihren Daten; ihr Haupt-Teil bekommt genau diese, ein nicht angeforderter Dienst ist nicht erreichbar.
  - Prüfung: critical · Typtest und Test mit einer Erweiterung unter `fixtures/`: genannter Dienst vorhanden, nicht genannter fehlt · manual
- [ ] Jeder Handler bekommt den Anfragekontext vom Host: `caller`, `environment`, `page`, `scope` und `current()`; Ordner und Bereich des Aufrufers sind kein Dienst (E137). `current()` antwortet mit nein, sobald der Aufrufer eine andere Umgebung zeigt oder seine Seite geschlossen, im Laden oder abgestürzt ist; `page` ist `null`, wenn der Aufrufer kein Fenster ist.
  - Prüfung: critical · Test mit zwei Fenstern und zwei Umgebungen; Test: Umgebung während eines `await` wechseln; Test mit einem Aufrufer ohne Fenster · manual
- [ ] Eine Kern-Erweiterung nennt ihre eigenen Ports in ihren Daten unter `ports`, neben `services` und `calls`; ihr Haupt-Teil bekommt sie als `context.ports`. Ein Port, der im Umbau neu entsteht, hängt von Anfang an dort und ist kein Glied von `core`; die sieben Einträge `ports.*` der Liste ziehen erst in 93 um.
  - Prüfung: standard · Typtest; Test mit einer Erweiterung unter `fixtures/`, die einen eigenen Port nennt; Regeltest: Ein Port an `context.ports` zählt nicht als Glied · manual
- [ ] `files` liest, schreibt mit erwarteter Fassung (`update` mit `expect`), beobachtet (`watch`) und stellt Bildadressen aus (`imageUrl`), und zwar nur in einer Wurzel vom Typ `Root`, die der Host ausgestellt hat (Abschnitt 3 der Einordnung). In diesem Ticket ist das die Umgebung des Aufrufers. Die Sperre aus `src/shared/extension-api/guards.ts` (`blockedWrite`) gilt auch für Kern-Erweiterungen (E163).
  - Prüfung: critical · Test: Ein Pfad außerhalb der Wurzel, eine selbst gebaute Wurzel und ein gesperrter Pfad antworten je mit einem geschlossenen Grund · manual
- [ ] `files` nennt die Typen des Ports `EnvironmentFiles` und kopiert sie nicht; `log` schreibt einen Fehler mit Vorgang und Kennung der Erweiterung ins Protokoll.
  - Prüfung: standard · Typecheck; Test von `log` mit dem Fake des Ports · manual
- [ ] `canvas` hält keinen Eintrag der Erlaubnisliste mehr und bekommt kein `core`.
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` mit fünf Einträgen weniger; `npm run probe:remove -- canvas` · manual
- [ ] `docs/howto/neue-kern-erweiterung.md` und `docs/architecture.md` beschreiben `services` und den Anfragekontext.
  - Prüfung: standard · Dokumente im Diff · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
