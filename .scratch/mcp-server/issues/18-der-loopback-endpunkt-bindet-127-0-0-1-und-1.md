---
stage: build
---

# 18: Der Loopback-Endpunkt bindet `127.0.0.1` und `::1`

**What to build:** Der ausgelieferte Endpunkt für `/mcp/*` bindet beide Loopback-Adressen, damit kein fremder Prozess `[::1]:<Port>` neben ihm halten kann.

**Type:** bug

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · Entscheidungen 84, 196

**Anforderungen:** A26

Befund N5 der [zweiten Prüfung](../../architecture/research/einordnung/l-zweite-pruefung-http-remote-control.md): `localhost` ist als `Host` erlaubt, gebunden wird heute nur `127.0.0.1` (`src/main/adapters/mcp-http/http-host.ts`). Unter Windows löst `localhost` zuerst auf `::1` auf, und dort lässt sich derselbe Port binden, während `127.0.0.1` gehalten wird (am 24. Dezember 2026 unter Windows 11 mit Node gemessen; macOS und Linux sind nicht gemessen). Betroffen ist ein von Hand geschriebenes `localhost` bei einem zweiten Benutzer am Rechner. Das Ticket hängt an nichts aus dem Umbau; agenten-zugriff/55 baut dieselbe Regel für `/api/v1`.

## Abnahmekriterien

- [x] Der Endpunkt bindet `127.0.0.1:<Port>` und `[::1]:<Port>` mit denselben Regeln für `Host`, `Origin`, Token und Pfad; `hostAllowed` (`src/shared/mcp/endpoint.ts`) lässt zusätzlich `[::1]:<Port>` gelten.
  - Prüfung: critical · Test: derselbe Aufruf über `127.0.0.1`, `[::1]` und `localhost`; Test der Regeln je Adresse · manual
  - Beleg: test · tests/unit/main/mcp-endpoint/loopback.platform.test.ts, „derselbe Aufruf über …, mit denselben Regeln“, `::1` in der CI belegt; CI-Lauf 51837270091 grün · 4576046ce
- [x] Hält ein fremder Prozess eine der zwei Adressen, startet der Endpunkt nicht, meldet `port-in-use` und gibt die schon gebundene Adresse wieder frei.
  - Prüfung: critical · Test mit einem fremden Listener auf `[::1]:<Port>` und einem auf `127.0.0.1:<Port>` · manual
  - Beleg: test · tests/unit/main/mcp-endpoint/loopback.platform.test.ts, „hält ein fremder Prozess …, meldet er port-in-use und hält keine Adresse“; CI-Lauf 51837270091 grün · 4576046ce
- [x] Kennt der Rechner kein IPv6 (der Bind auf `::1` scheitert, weil es die Adresse nicht gibt), läuft der Endpunkt nur auf `127.0.0.1` und meldet `running`.
  - Prüfung: standard · Unit-Test am Port mit einem Fake, der die Adresse nicht kennt · manual
  - Beleg: test · tests/unit/main/mcp-endpoint/loopback.test.ts, „Rechner ohne IPv6 › der Endpunkt meldet running“; CI-Lauf 51837270091 grün · 4576046ce
- [ ] Unter Windows, macOS und Linux gilt dasselbe: Ein zweiter Bind auf eine der zwei Adressen scheitert, solange der Endpunkt läuft, und nach dem Stoppen sind beide frei.
  - Prüfung: review · `*.platform.test.ts` je System · manual
- [x] Minimaps eigene Einträge (`.mcp.json`, Umgebungsvariablen der Terminals) nennen weiter `127.0.0.1`.
  - Prüfung: standard · Die bestehenden Tests der Einträge laufen · manual
  - Beleg: test · tests/unit/main/mcp-endpoint/project/ und tests/unit/main/mcp-endpoint/endpoint.test.ts, „Variablen für Terminals und Sessions“; CI-Lauf 51837270091 grün · 4576046ce

## Comments

- 25. Dezember 2026, Umsetzung: Der Bind steht in `src/main/adapters/mcp-http/loopback.ts`, die Fälle je System in `tests/unit/main/mcp-endpoint/loopback.platform.test.ts`. Gemessen ist bisher nur Linux ohne IPv6 (Kernel ohne `::1`): Dort läuft der Endpunkt auf `127.0.0.1`, und die Fälle mit `::1` sind übersprungen. Linux mit IPv6, macOS und Windows zeigt erst die CI.
- 2026-12-26, Haken nach dem Schnitt M1 (`4576046ce`, Paket „frei“, CI-Lauf 51837270091 grün). Offen: Kriterium 4: belegt ist nur Linux, macOS und Windows liefen noch nicht.
