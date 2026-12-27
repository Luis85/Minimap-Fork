---
stage: verify
---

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

- [x] Projektauswahl, Kopf und Navigation sehen aus wie im Clickdummy und nutzen die Bausteine `ScreenTop`, `TabBar`, `RowButton` und `GroupTitle` aus dem Design-System. Noch nicht umgestellte Ansichten bleiben unverändert benutzbar.
  - Prüfung: review · Bilder vorher und nachher · manual
- [x] Die Richtlinie der Seite ist nicht gelockert. Ohne Internet, nur im WLAN, stehen alle Symbole, Schriften und Stile da, und der Browser meldet keinen Verstoß.
  - Prüfung: critical · E2E mit gesperrtem Netz nach außen
- [x] Das Bündel der Desktop-App enthält weder Nuxt UI noch Tailwind.
  - Prüfung: standard · Bericht über den Einstieg der App
- [x] Die gepackte Handyseite wächst um höchstens 200 kB; ist das nicht zu halten, steht der gemessene Wert mit Grund in den Comments.
  - Prüfung: standard · Messung vorher und nachher
- [ ] Was die Seite am iPhone gelernt hat, gilt weiter: Platz unter der Statusleiste (209), Balken unten, Tastatur und Wischgesten (201).
  - Prüfung: standard · vorhandene Tests, dazu am iPhone · manual
- [x] Was vorher ging, geht weiter: Die vorhandenen Komponenten- und E2E-Tests dieser Ansichten bestehen, geändert nur, wo das Zielbild es verlangt; jede geänderte Erwartung steht in den Comments.
  - Prüfung: critical · vorhandene Tests · manual
- [x] Bei 390 und 320 px ist nichts Bedienbares abgeschnitten, auch auf Englisch; Ziele messen mindestens 44 px, Text hat mindestens 4,5 zu 1 Kontrast.
  - Prüfung: review · Bilder der Handyseite · manual
- [x] Die ersetzten eigenen Stile und Bausteine dieser Ansichten sind gelöscht.
  - Prüfung: review · Durchsicht

## Comments

- 26.12.2026, Projektleitung: Aus dem Zielbild geschnitten, das der Nutzer am selben Tag angenommen hat (#386).
- 26.12.2026, Umsetzung: Die Vermutung zur Richtlinie ist vorab geprüft, an einer Probeseite mit zwölf Bausteinen im ignorierten Ordner `artifacts/tmp/` (Rezept des Clickdummys, am Projekt ist nichts installiert). Gemessen in Chromium unter der echten `CONTENT_SECURITY_POLICY`:
  - **Ohne Vorkehrung** sperrt sie die Farben von Nuxt UI ganz (`--ui-primary` ist leer), und schon die leere Seite verstößt dreimal: zweimal `colors.js` von Nuxt UI, einmal `vaul-vue` (das Blatt von unten).
  - **Mit einem kleinen Plugin beim Bauen**, das beide Stile in die Stildatei schreibt, gibt es bei Knopf, Zeichen, Marke, Meldung, Schalter, Reitern, Feldern, Blatt, Menü, Auswahl und Fenster keinen Verstoß und keine Anfrage nach außen. Die Richtlinie bleibt, wie sie ist. Die Zeichen werden beim Bauen eingebettet.
  - **Größe** der Probe samt Vue: JavaScript 127 kB, CSS 29 kB gepackt. Die Grenze von 200 kB Zuwachs ist damit voraussichtlich zu halten; gemessen wird sie an der echten Seite.
  - Nicht geprüft: Safari am iPhone.
- 26.12.2026, Projektleitung: Pakete in das gemeinsame `node_modules` installiert, ohne Skripte und ohne `package.json` zu ändern. Alle aus der npm-Registry, Signaturen geprüft, keine bekannten Lücken. Von den vorhandenen Paketen änderte sich nur `@rolldown/pluginutils` (1.1.1 auf 1.1.2); `@vueuse/*` 14.4.0 liegt jetzt eine Ebene höher. App und Handyseite bauen, 207 Tests mit `@xyflow/vue` bestehen. `npm ci` mit einer Paketliste, die Nuxt UI enthält, geht unter npm 12.2.3 ohne Ausnahme; nur das Erzeugen der Liste braucht sie.
- 26.12.2026, Umsetzung: gebaut. Haus, Kopf und Navigation stehen in Nuxt UI, mit `ScreenTop`, `TabBar`, `RowButton` und `GroupTitle` nach dem Clickdummy; die Reiter folgen 222.
  - **Übrige Ansichten:** Chats, Ordnen, Chat, Blatt, Mindmap, Backlog, Pull Request, Dateien, Inbox und Einstellungen bei 390, 320 und quer 844 px mit Nuxt UI, aber noch altem Kopf, Bild gegen Bild verglichen: gleich bis auf Uhrzeit und Adresse. Der Grundreset von Tailwind fehlt dafür; er hätte sie verschoben. Neu ist an ihnen nur der gemeinsame Kopf und die Leiste.
  - **Richtlinie:** unverändert. `scripts/phone/nuxt-ui.ts` schreibt Stile und Zeichen beim Bauen in die Seite. In Chromium und WebKit unter der echten Richtlinie kein Verstoß und keine Anfrage nach außen. Das Handy der E2E-Tests hat ab jetzt kein Netz nach außen, und jeder Versuch lässt den Fall scheitern.
  - **Größe** gepackt: JavaScript 428 auf 468 kB, CSS 17 auf 45 kB, zusammen 68 kB mehr.
  - **Maße:** 390, 320 und 844 px, deutsch, dazu Haus, Chats und Pull Request englisch: Ziele in Kopf, Leiste und Haus mindestens 44 px, nichts ragt hinaus, Kontrast mindestens 7,1 zu 1.
  - **Geänderte Erwartungen:** „Alle Projekte“ steht am Ende der offenen Projekte statt am Anfang. Eine Zeile nennt auch „nichts wartet“, „zuletzt gewählt“ und „Der Rechner öffnet es beim Antippen“; „zuletzt gewählt“ löst den Haken ab. Die Überschrift heißt „Projekt wählen“ statt „Projekte“. Drei Tests finden Zeilen, Kopf und „Weiter“ über Text oder `data-slot` statt über alte Klassen.
  - **Abweichung vom Clickdummy:** Lange Titel im Chat behalten zwei Zeilen (bis 134). Quer steht die Leiste in einer Zeile. Der Name des Rechners fehlt im Kopf, weil die Seite ihn nicht kennt.
  - Die Vorlagen von Nuxt UI liegen je Worktree in `artifacts/phone-ui/`, nicht im gemeinsamen `node_modules`. Die neuen Pakete stehen in der Liste für die Lizenzdatei.
  - Am iPhone nicht geprüft. E2E, volle Typprüfung und der Bericht über den Einstieg der App laufen erst in der CI.
- 26.12.2026, Umsetzung: Zwei Fehler nach dem Push, beide von der CI gefunden.
  - Zwei alte Prototypen banden den ersetzten Kopf und die Leiste ein; sie haben jetzt ihre eigene frühere Fassung.
  - Der Server ersetzt beim Ausliefern den Kopf der Seite und strich dabei `class="dark"`: Nuxt UI hätte helle Farben gezeigt. Meine Messung lief ohne diesen Server und sah es nicht. Er behält jetzt, was dort steht; ein Test prüft es am echten Bau.
- 26.12.2026, Umsetzung: `Entwurf grün` auf `6723574bda` ([Lauf 52011449162](https://github.com/MichaelKayos/Minimap/actions/runs/52011449162)), auch E2E ohne Netz nach außen. Nuxt UI und Tailwind kommen nur über `vite.config.phone.ts` und `src/renderer/src/phone/` herein, der Bau der App kennt sie nicht. Offen: das iPhone (Kriterium 5).
