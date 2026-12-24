# 65: Host-Dienste `windows`, `settings` und `system` für harness-details, system-monitor und worktrees

**What to build:** Drei weitere Host-Dienste: `windows` nennt die Fenster und ihre Umgebungen, `settings` liest, setzt und beobachtet die eigenen Einstellungen einer Erweiterung, `system` öffnet die Dialoge des Systems. Drei Erweiterungen verlieren damit ihre technischen Einträge.

**Type:** task

**Blocked by:** 57, 94

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 137, 163

**Anforderungen:** A10

Einträge, die dieses Ticket entfernt (7 von 122 in `tests/lint/core-glieder-erlaubt.ts`): `harness-details`: `settings`, `registry`; `system-monitor`: `registry`, `scopes`, `log`; `worktrees`: `registry`, `system`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md). Die Einstellungen von `harness-details` sind seit 94 Definitionen der Schicht; hier fällt nur das Glied.

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] `windows` nennt die Fenster einer Umgebung, das Fenster mit Fokus, ob eines sichtbar ist und die Umgebung einer fremden Seite (`environmentOf(page)`, für den Systemmonitor); `focus` holt ein Fenster nach vorn. Den Dienst bekommen nur Kern-Erweiterungen; Nutzer-Plugins behalten `environment.active()` (E137, E163).
  - Prüfung: standard · Typtest; Test mit zwei Fenstern und zwei Umgebungen · manual
- [ ] `settings` kennt `get`, `set` und `watch` und erreicht nur die Schlüssel der eigenen Erweiterung; ein fremder Schlüssel antwortet `not-allowed`. Der Dienst ruft die Einstellungsschicht und hält keine eigene Ablage.
  - Prüfung: critical · Test mit eigenem und fremdem Schlüssel; Ereignis bei `watch` · manual
- [ ] `system` zeigt Meldung, Ordner-, Datei- und Speicherdialog und öffnet einen Eintrag einer Wurzel im System (`openPath`). Den Dienst bekommen vorerst nur Kern-Erweiterungen (E163). Ohne Seite (`page` ist `null`) gilt eine Meldung als abgelehnt.
  - Prüfung: standard · Typtest; Test mit dem Fake des Ports, mit und ohne Seite · manual
- [ ] Die 7 Einträge aus dem Hinweis stehen nicht mehr in `tests/lint/core-glieder-erlaubt.ts`; kein neuer kommt dazu.
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` läuft mit der kürzeren Liste · manual
- [ ] Die Probe „Entfernen“ läuft für `harness-details`, `system-monitor`, `worktrees`.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
