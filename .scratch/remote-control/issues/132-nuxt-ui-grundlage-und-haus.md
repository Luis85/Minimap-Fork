# 132: Nuxt UI als Grundlage, zuerst am Haus

**What to build:** Die Handyseite baut mit Nuxt UI und dem Theme aus dem Styleguide; Projektauswahl, Kopf und Navigation benutzen es schon.

**Type:** task

**Blocked by:** 131

**Status:** ready-for-agent

Plan: [Zielbild](https://github.com/MichaelKayos/Minimap/blob/feature/remote-sitemap/.scratch/remote-control/specs/zielbild/README.md) · [Design-System](https://github.com/MichaelKayos/Minimap/blob/feature/remote-sitemap/.scratch/remote-control/specs/zielbild/design-system.md) · [Styleguide](https://github.com/MichaelKayos/Minimap/blob/feature/remote-sitemap/.scratch/remote-control/specs/zielbild/styleguide.md) · [Clickdummy](https://github.com/MichaelKayos/Minimap/blob/feature/remote-sitemap/.scratch/remote-control/prototype/zielbild/README.md)

**Nutzen:** Alle neuen Ansichten für Watcher, Backlog, Chatbaum und Feedback entstehen danach auf einer Grundlage, statt jede eigene Knöpfe und Listen mitzubringen.

## Hinweise zum Bau

- Nuxt UI ist noch keine Abhängigkeit. Der Clickdummy lief mit `@nuxt/ui` 4.13.3 und `tailwindcss` 4.3.5.
- **Neue Pakete ändern `package-lock.json`, und der Update-Dienst hält dann an.** Alle Worktrees teilen sich `node_modules`. Vor dem Push in `umsetzung.md` Bescheid geben; die Installation macht die Projektleitung mit Zusage des Nutzers.
- Die Seite erlaubt nur eigene Skripte, Stile und Verbindungen (`CONTENT_SECURITY_POLICY` in `src/main/adapters/remote-control/index.ts`). **Vermutet, zuerst prüfen:** Nuxt UI fügt zur Laufzeit Stile ein und holt Symbole von einem fremden Server. Dann Stile und Symbole beim Bauen einbetten, die Richtlinie nicht lockern.
- Größe heute (`1fef366408`): JavaScript 1271 kB, gepackt 420 kB; CSS 78 kB, gepackt 16 kB.
- Nur `vite.config.phone.ts` und `src/renderer/src/phone/`. Die Desktop-App bekommt weder Nuxt UI noch Tailwind.

## Abnahmekriterien

- [ ] Projektauswahl, Kopf und Navigation sehen aus wie im Clickdummy und nutzen die Bausteine `ScreenTop`, `TabBar`, `RowButton` und `GroupTitle` aus dem Design-System. Noch nicht umgestellte Ansichten bleiben unverändert benutzbar.
  - Prüfung: review · Bilder vorher und nachher · manual
- [ ] Die Richtlinie der Seite ist nicht gelockert. Ohne Internet, nur im WLAN, stehen alle Symbole, Schriften und Stile da, und der Browser meldet keinen Verstoß.
  - Prüfung: critical · E2E mit gesperrtem Netz nach außen
- [ ] Das Bündel der Desktop-App enthält weder Nuxt UI noch Tailwind.
  - Prüfung: standard · Bericht über den Einstieg der App
- [ ] Die gepackte Handyseite wächst um höchstens 200 kB; ist das nicht zu halten, steht der gemessene Wert mit Grund in den Comments.
  - Prüfung: standard · Messung vorher und nachher
- [ ] Was die Seite am iPhone gelernt hat, gilt weiter: Platz unter der Statusleiste (209), Balken unten, Tastatur und Wischgesten (201).
  - Prüfung: standard · vorhandene Tests, dazu am iPhone · manual
- [ ] Was vorher ging, geht weiter: Die vorhandenen Komponenten- und E2E-Tests dieser Ansichten bestehen, geändert nur, wo das Zielbild es verlangt; jede geänderte Erwartung steht in den Comments.
  - Prüfung: critical · vorhandene Tests · manual
- [ ] Bei 390 und 320 px ist nichts Bedienbares abgeschnitten, auch auf Englisch; Ziele messen mindestens 44 px, Text hat mindestens 4,5 zu 1 Kontrast.
  - Prüfung: review · Bilder der Handyseite · manual
- [ ] Die ersetzten eigenen Stile und Bausteine dieser Ansichten sind gelöscht.
  - Prüfung: review · Durchsicht

## Comments

- 26.12.2026, Projektleitung: Aus dem Zielbild geschnitten, das der Nutzer am selben Tag angenommen hat (#386).
- 26.12.2026, Umsetzung: Die Vermutung zur Richtlinie ist vorab geprüft, an einer Probeseite mit zwölf Bausteinen im ignorierten Ordner `artifacts/tmp/` (Rezept des Clickdummys, am Projekt ist nichts installiert). Gemessen in Chromium unter der echten `CONTENT_SECURITY_POLICY`:
  - **Ohne Vorkehrung** sperrt sie die Farben von Nuxt UI ganz (`--ui-primary` ist leer), und schon die leere Seite verstößt dreimal: zweimal `colors.js` von Nuxt UI, einmal `vaul-vue` (das Blatt von unten).
  - **Mit einem kleinen Plugin beim Bauen**, das beide Stile in die Stildatei schreibt, gibt es bei Knopf, Zeichen, Marke, Meldung, Schalter, Reitern, Feldern, Blatt, Menü, Auswahl und Fenster keinen Verstoß und keine Anfrage nach außen. Die Richtlinie bleibt, wie sie ist. Die Zeichen werden beim Bauen eingebettet.
  - **Größe** der Probe samt Vue: JavaScript 127 kB, CSS 29 kB gepackt. Die Grenze von 200 kB Zuwachs ist damit voraussichtlich zu halten; gemessen wird sie an der echten Seite.
  - Nicht geprüft: Safari am iPhone.
- 26.12.2026, Projektleitung: Pakete in das gemeinsame `node_modules` installiert, ohne Skripte und ohne `package.json` zu ändern. Alle aus der npm-Registry, Signaturen geprüft, keine bekannten Lücken. Von den vorhandenen Paketen änderte sich nur `@rolldown/pluginutils` (1.1.1 auf 1.1.2); `@vueuse/*` 14.4.0 liegt jetzt eine Ebene höher. App und Handyseite bauen, 207 Tests mit `@xyflow/vue` bestehen. `npm ci` mit einer Paketliste, die Nuxt UI enthält, geht unter npm 12.2.3 ohne Ausnahme; nur das Erzeugen der Liste braucht sie.
