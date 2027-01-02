---
stage: verify
---

# 331: Der Dienst der App übernimmt keine Ordner von npm in seinen PATH

**What to build:** `npm run app:dienst -- einrichten` schreibt den `PATH` des Nutzers in die Unit, ohne die Ordner, die `npm run` davor setzt.

**Type:** bug

**Status:** ready-for-agent

## Was passiert

`setUp` (`scripts/dev/app-dienst.mjs`) übernimmt `process.env.PATH` unverändert in `minimap-app.service`. Die Anleitung ruft den Befehl über `npm run` auf, und npm stellt dabei eigene Ordner voran: `node_modules/.bin` des Worktrees und jedes Ordners darüber sowie `node-gyp-bin` aus npm selbst.

So geschehen am 28.12.2026 beim Einrichten der Regel aus 329: Die Unit bekam acht zusätzliche Ordner. Die App und die Sessions darin erben sie. Ein Agent findet dann zuerst die Programme aus `node_modules/.bin` von Minimap, auch wenn er in einem anderen Projekt arbeitet.

Die Unit auf dem Rechner ist von Hand zurückgesetzt. Jedes weitere Einrichten über `npm run` bringt den Fehler zurück.

## Was passieren sollte

In der Unit steht derselbe `PATH`, gleich ob das Skript über `npm run` oder direkt mit `node` läuft.

## Hinweise zum Bau

- Das Filtern gehört als reine Funktion nach `scripts/lib/app-dienst.mjs`, neben `unitOf`.
- Weg fallen nur Ordner, die npm voranstellt. Ein Ordner, den der Nutzer selbst eingetragen hat, bleibt in seiner Reihenfolge.

## Abnahmekriterien

- [x] Ein `PATH` mit den vorangestellten Ordnern von npm steht ohne sie in der Unit; Reihenfolge und übrige Ordner bleiben gleich.
  - Prüfung: standard · Unit-Test, vorher rot · manual
  - Beleg: test · tests/unit/scripts/app-dienst.test.ts, „PATH ohne die Ordner von npm“, vorher 4 rot, danach 42 grün; Probe mit echtem `npm exec` ergab genau den PATH davor · ffd941e157
- [x] Ein `PATH` ohne Ordner von npm bleibt unverändert.
  - Prüfung: standard · Unit-Test · manual
  - Beleg: test · tests/unit/scripts/app-dienst.test.ts, „bleibt ohne npm unverändert“ grün · ffd941e157

## Comments

**28.12.2026:** Gefunden bei 329.

**28.12.2026:** `Entwurf grün` auf 2c2212e7c5 (#405).

**28.12.2026:** Dazu die 11 Funktionen über der Schwelle in `scripts/dev/app-dienst.mjs`, `scripts/lib/app-dienst.mjs`, `scripts/lib/memory-limit.mjs` und `scripts/quality/schwer.mjs` geteilt (b6df940084), Aufteilung mit #372. Mit gemessener Coverage meldet `fallow health` dort nichts mehr. Verhalten unverändert: Eine Probe mit Attrappen für systemd, GitHub und App (Einrichten, Entfernen, Update, Absturz mit Rückfall, stumme App) gab davor und danach dasselbe aus. „Coverage und fallow“ wird erst grün, wenn auch die 75 Funktionen aus #372 in der Basis sind.
