# E2E in Pull Requests nur unter Linux, je System ein Plattform-Job

Folgt auf die Spec CI-Tempo (`.scratch/technik/specs/ci-tempo.md`). GitHub stellt dem Repository fünf macOS-Runner, die sich alle Branches teilen. Mit neun macOS-Jobs je Pull Request warteten Jobs oft ohne Runner bis zum Abbruch, ohne einen Schritt zu laufen; der Pull Request blieb rot, obwohl kein Test gescheitert war.

## Entscheidung

Die E2E-Suite läuft bei Pull Requests nur unter Linux. Ihre Fake-Stufe ersetzt Plattform, `claude` und Terminal (`tests/fakes/platform.ts`, `terminal-fixture.cjs`) und prüft auf jedem System dasselbe Verhalten der Oberfläche. Linux-Runner gibt es reichlich.

Was ein System eigen hat (Pfade und ihr Quoting, Tastenbelegung, Prozessbaum, ConPTY, Fenster, Paket), prüfen Unit-, Komponenten- und PTY-Tests. Sie laufen unter macOS und Windows in genau einem Job „Plattform“ je System, zusammen mit dem Bau des Pakets und seinem Start. Auch der Rauchtest im Browser (`test:web`) misst Schrift und Layout des Systems und bleibt darum im Plattform-Job unter macOS; unter Linux brach eine Leiste bei 200 % Zoom um (technik/235). ESLint, Coverage, fallow mit Coverage und der Lauf unter Node 26 ziehen nach Linux.

Unter macOS und Windows läuft die ganze E2E-Suite nachts auf `main`, von Hand und bei einem Pull Request mit dem Label `alle-systeme`. Die README-Screenshots entstehen nur unter macOS außerhalb von Pull Requests. Der nächtliche Flake-Lauf misst auch Linux.

## Folgen

- Je Pull Request braucht die CI einen macOS-Job statt neun.
- Eine Regression, die nur unter macOS oder Windows auftritt und die kein Unit-, Komponenten- oder PTY-Test abdeckt, fällt erst in der Nacht auf. Wer Terminal, Pfade, Fenster oder Paket eines Systems ändert, setzt das Label `alle-systeme`.
- Fälle der E2E-Suite, die nur unter Windows oder macOS laufen, wandern in Unit-, Komponenten- oder PTY-Tests (technik/233); in Journeys stehen keine Weichen nach dem System mehr.
- Linux ist für Minimap experimentell. Ein Fehler nur unter Linux hält einen Pull Request trotzdem an; behoben wird er dort, wo er liegt: im Test, wenn er die Umgebung betrifft, sonst in der App.
- Coverage und CRAP misst die CI unter Linux; Zweige nur für Windows oder macOS zählen dort als nicht abgedeckt.
