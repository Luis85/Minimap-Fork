# Zielbild von Remote Control ausprobieren

Alle 30 Ansichten der [Sitemap](../../specs/zielbild/sitemap.md) mit echten Komponenten von Nuxt UI, für die zwölf [Abläufe](../../specs/zielbild/user-flows.md). Chats, Agenten, Pull Requests und Antworten sind erfunden. Es gibt kein Netz, keinen Rechner und nichts wird gespeichert.

## Bauen

Im eingerichteten Worktree, aus dem Projektstamm. Nuxt UI liegt nur im ignorierten Ordner `artifacts/tmp/`, `package.json` bleibt unverändert.

```sh
npm install --prefix artifacts/tmp/zielbild-ui --no-audit --no-fund --ignore-scripts @nuxt/ui@4.13.3 tailwindcss@4.3.5 @iconify-json/lucide
node .scratch/remote-control/prototype/zielbild/build.mjs          # dist/clickdummy.html, rund 1,3 MB, läuft offline
node .scratch/remote-control/prototype/zielbild/build.mjs --watch  # Server mit Neuladen
```

Das Eingabefeld ist eine vereinfachte Fassung des PhoneComposer der Handyseite, siehe [`teile/`](../teile/README.md). Anhänge bleiben im Browser.

Der Build nutzt die Vite-Konfiguration der [Werkbank](../../../../docs/howto/clickdummy.md), aber weder ihr Kit noch die Stile der Desktop-App: Deren Regeln überschrieben das Theme, um das es hier geht. Darum hat der Entwurf ein eigenes Menü.

## Durchspielen

Unten steht **Prototyp**, gestrichelt und nicht Teil der App:

- **Abläufe:** beginnt einen der zwölf Abläufe mit passenden Daten und nennt, was man antippt.
- **Ansichten:** springt zu jeder Ansicht.
- **Lagen:** getrennt, neue Fassung, fehlende Rechte, Ordner ohne Git, Rechner ohne Fenster, GitHub antwortet nicht.
- **Styleguide** und **Design-System:** dieselben Bausteine mit ihren Zuständen.

Der Pfeil daneben beginnt von vorn. Jede Stelle lässt sich verlinken:

| Hash | Zeigt |
| --- | --- |
| `#UC1` bis `#UC12` | einen Ablauf ab seinem Anfang |
| `#H1`, `#B2`, … | eine Ansicht |
| `#C3=terminal`, `#C3=fremd`, `#B2=p42` | eine Ansicht mit einem bestimmten Gegenstand |
| `#styleguide`, `#design-system` | die beiden Übersichten |

Mit `#UC12` öffnet sich der Arbeitsstand „Produktsuche“ im Shop. Jede der drei Aktivitäten öffnet den zugehörigen Pull Request. „Zurück“ führt wieder zur Gruppe.

Der Zugangscode zum Koppeln ist 426813.

## Aufbau

| Datei | Inhalt |
| --- | --- |
| `theme.mjs`, `theme.css` | das Theme für Nuxt UI, erklärt im [Styleguide](../../specs/zielbild/styleguide.md) |
| `parts/` | die Bausteine, erklärt im [Design-System](../../specs/zielbild/design-system.md) |
| `views/` | die Ansichten; welche zu welcher Kennung gehört, steht in `Phone.vue` |
| `map.ts`, `flows.ts` | Sitemap und Abläufe als Daten |
| `store.ts`, `data.ts` | Zustand, Weg durch die Ansichten, Beispieldaten |

## Anders als später

- Der Rechner ist nur gespielt: „Am Rechner bestätigt“ ist ein Knopf auf dem Handy, Antworten kommen nach festen Zeiten.
- „Neu laden“ zeigt nur die Meldung. Ein echtes Neuladen im Browser beginnt von vorn.
- Wischgesten, Tastatur am iPhone, das Übertragen von Bildern und Dateien, eigene Gruppen anlegen und Querverweise anlegen fehlen.
- Nur Deutsch und nur dunkel, wie die heutige Handyseite.
