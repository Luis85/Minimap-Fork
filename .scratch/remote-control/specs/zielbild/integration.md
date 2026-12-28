# Übergabe an den Integration Manager

Für [#386](https://github.com/MichaelKayos/Minimap/pull/386) liegt im Fork der Zweig `integration/remote-sitemap` bereit. Ziel ist `feature/remote-sitemap`. Die Entscheidung über die Übernahme bleibt beim Auftraggeber.

## Was gehört zusammen?

- **Basis** ist [`39cea37485`](https://github.com/MichaelKayos/Minimap/commit/39cea37485d5b2090f249b8da03729c4ebf8340d). Der Integrationszweig enthält die Arbeit aus [`refine/remote-sitemap` bei `b169e3fb5a`](https://github.com/Luis85/Minimap-Fork/tree/b169e3fb5affa4e2eda4fd53eec7a0548033d976) als zusammenhängende Änderung. Nur den Integrationszweig übernehmen. Ein zweites Einspielen würde die Änderungen doppeln.
- **Umfang** sind die beiden Verzeichnisse `specs/zielbild/` und `prototype/zielbild/` unter `.scratch/remote-control/`. Der Clickdummy verwendet das Plus-Menü und die UI-Pakete der Basis. Bei einem neuen Basisstand zuerst die Schnittstellen von `PhoneComposer`, `ScreenDock` und `useImages` prüfen.
- **Produktstand** ist im [Zielbild](README.md) mit Codebelegen aus #372 bei `a915f23496` und einem Ticket-Nachtrag zu `9a5db25750` festgehalten. Bei der späteren Umsetzung die jeweils betroffene Aussage „heute“ erneut am Zielcode prüfen.

## Abnahme auf dem Handy

1. [Clickdummy bauen](../../prototype/zielbild/README.md). Mit `#Studio` starten. Im Backlog unter „Arbeitsstände“ #386 öffnen und die vier Artefakte finden.
2. Den Clickdummy öffnen. Einen konkreten Schritt ändern, die Vorschau prüfen und zurückkehren. Die Änderung muss am gewählten Schritt hängen. Im Prüfmodus eine Beobachtung und eine Idee getrennt erfassen.
3. Eine Fassung abnehmen und ihre Umsetzung planen. Im App-Beispiel Feedback erfassen. Der Rückweg muss zur betroffenen Fassung und Seite führen. Eine spätere Änderung darf die Abnahme der alten Fassung nicht umschreiben.
4. Über [Erststart und zwölf Abläufe](user-flows.md) die Projektkarte vom ersten Gespräch bis zum geschlossenen oder gemergten PR verfolgen. Bei 320 und 390 px auf Umbruch, Tastatur, sichtbaren Fokus und mindestens 44 px große Ziele achten.

## Technische Gegenprobe

Im eingerichteten Klon mit Node 24, Chromium und den Paketen der Basis nacheinander ausführen.

```sh
p=.scratch/remote-control/prototype/zielbild
git diff --check 39cea37485d5b2090f249b8da03729c4ebf8340d...HEAD
git diff --stat 39cea37485d5b2090f249b8da03729c4ebf8340d...HEAD
node "$p/build.mjs"
node "$p/check.mjs"
node "$p/check.mjs" --seiten
npm run check:push
```

## Was bleibt für die App?

Studio, ECS, Agenten, Installation und GitHub sind simuliert. Vor einer echten Ausführung zuerst die [Übergabe am PR](studio-am-pr.md) mit einer freigegebenen Fassung erproben. Danach veraltete Aufträge, fehlende Rechte und Wiederaufnahme nach Abbruch testen. Der Clickdummy ist kein Nachweis für die Rechteprüfung im Dienst. Die Geräteabnahme mit iPhone und VoiceOver steht aus.
