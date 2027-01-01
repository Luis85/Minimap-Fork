---
stage: verify
---

# 259: Am Handy ist nur hervorgehoben, was etwas bedeutet

**What to build:** Remote Control kommt ohne Hover- und Druckzustände aus. Eine feste, kurze Liste sagt, was hervorgehoben sein darf, etwa ein offenes Menü, und eine Prüfung hält sie ein.

**Type:** task

**Blocked by:** 254, 255, 150

**Status:** ready-for-agent

Meldung: FB-061 (zweiter Teil) · Verwandt: 258 (Rahmen an Titel und Fußbereich), 59 (Politur der Handyseite), 231, 232 (ruhigeres Eingabefeld, Navigation), 134 bis 137 (Zielbild)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: „Ich möchte im Remote Control keine active states oder hover states. Nur wenn zum Beispiel ein menü offen ist. Das sind für mobile sehr bewusst einzusetzende gestaltungselemente“

**Nutzen:** Was hervorgehoben ist, hat eine Bedeutung. Nichts leuchtet auf oder bleibt nach einem Tipp eingefärbt stehen.

## Befund

**Belegt** (nur gelesen): Eigene Hover- und Druckzustände gibt es unter anderem in `RowButton.vue`, `TabBar.vue`, `AttachMenu.vue`, `MentionRow.vue`, `ApprovalBox.vue` und `composer-buttons.css`. Der graue Tipp-Schatten von Safari ist in `phone.css` schon ausgeschaltet.

**Vermutet:** Die Knöpfe von Nuxt UI bringen weitere Zustände mit.

## Abnahmekriterien

- [ ] Bei Bedienung mit dem Finger zeigt kein Element einen Hover- oder Druckzustand, auch nicht nach dem Loslassen. Das gilt auch für Knöpfe aus Nuxt UI.
  - Prüfung: standard · Test im Browser mit Berührung · Nutzer
- [ ] Hervorgehoben bleiben nur Zustände mit Bedeutung: offenes Menü oder Blatt am auslösenden Knopf, gewählter Reiter, gewählter Filter, gewählter Eintrag, gesperrt. Die Liste steht in den Gestaltungsregeln der Handyseite.
  - Prüfung: review · Bilder bei 390 px, hell und dunkel · Nutzer
- [x] Ein Tipp hat trotzdem sofort eine sichtbare Folge: Die Ansicht wechselt, oder am Ziel steht, dass es lädt oder sendet.
  - Prüfung: standard · Komponententest für Senden, Freigeben und Öffnen
- [x] Wer eine Tastatur anschließt und mit Tab wandert, sieht an Knöpfen und Feldern weiter, wo er ist.
  - Prüfung: critical · Test im Browser mit Tastatur
- [x] Eine Prüfung verhindert, dass neue Hover- oder Druckzustände in die Handyseite kommen.
  - Prüfung: standard · Lint-Regel oder Test über die Stile

## Comments

- 27.12.2026, Feedback: Auf Bitte der Projektleitung aus 258 herausgelöst. Annahmen: Auch kurze Druckzustände beim Tippen entfallen. Die Regel gilt für Remote Control, nicht für die App am Rechner.
- 27.12.2026, Projektleitung: freigegeben, nach 254, 255 und 150.
- 27.12.2026, Umsetzung: **gebaut**, die CI steht aus.
  - **Weg:** Beim Bauen der Handyseite fällt jede Regel mit `:hover` oder `:active` heraus (`scripts/phone/still-styles.ts`), auch aus Nuxt UI und den geteilten Stilen der App. Vorher 161 Fundstellen im Bündel, jetzt keine. In den eigenen Dateien stehen sie auch nicht mehr.
  - **Vermutung bestätigt:** Der größte Teil kam aus Nuxt UI.
  - **Browser:** 47 Knöpfe in sechs Ansichten mit erzwungenem Druck- und Hover-Zustand geprüft, keiner ändert sein Aussehen. Den Zustand habe ich erzwungen, weil eine nachgestellte Berührung ihn im Browser nicht auslöste; am iPhone bleibt es zu bestätigen. Mit Tab trug jedes erreichte Element einen Rahmen.
  - **Regel:** „The Still Phone Rule“ in `DESIGN.md`, geprüft von `tests/lint/handyseite-ohne-zeigerzustand.test.ts` und am fertigen Bündel in `phone-bundle.test.ts`.
  - **Sofortige Folge:** `TapAnswers.test.ts` für Senden, Freigeben und Öffnen.
  - „Hell und dunkel“ gibt es nicht: Die Handyseite kennt nur das dunkle Design.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 3, 4, 5 belegt. Offen: 1, 2: iPhone.
