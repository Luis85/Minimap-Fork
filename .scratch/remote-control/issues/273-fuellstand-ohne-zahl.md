# 273: Der Kontextknopf im Chat zeigt nur den Kreis, keine Zahl

**What to build:** Im Kopf des Chats steht der Füllstand des Kontextfensters nur noch als Kreis. Die Zahl steht in „Mehr zum Chat“.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-082 · Verwandt: 241 (Füllstand am Knopf), 60 (Kontextanzeige), 261 („Mehr zum Chat“), 274 (Knopf zur Mindmap)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: „in der chat toolbar soll der contextwindow indicator kein nummern label mehr haben“

**Nutzen:** Der Kopf wird ruhiger, und der Titel bekommt mehr Platz.

**Geändert gegenüber 241:** Dort war der Prozentwert am Knopf ein Kriterium.

## Befund

**Belegt** (nur gelesen, `ContextMeter.vue`): Neben dem Kreis steht die Zahl mit fest reserviertem Platz für sechs Zeichen. Unter 360 Pixel Breite fehlt sie schon heute. „Wird voll“ und „fast voll“ zeigt der Kreis selbst mit Punkt und Ausrufezeichen, „nicht gemessen“ gestrichelt.

## Abnahmekriterien

- [ ] Der Knopf zeigt in jedem Zustand nur den Kreis, ohne Zahl und ohne Strich als Platzhalter. Der frei gewordene Platz gehört dem Titel.
  - Prüfung: standard · Komponententest, Bilder bei 390 und 320 Pixel
- [ ] „Leer“, „nicht gemessen“, „wird voll“, „fast voll“ und „zuletzt bekannt“ sind am Kreis zu unterscheiden, nicht nur an der Farbe.
  - Prüfung: review · Bilder je Zustand
- [x] Vorleser hören weiter Prozentwert, „ca.“ und Stufe.
  - Prüfung: standard · Komponententest
- [ ] Ein Tipp öffnet „Mehr zum Chat“; dort steht der genaue Wert. Das Ziel bleibt 44 Pixel groß, und der Kreis sitzt in seiner Mitte.
  - Prüfung: standard · Komponententest, Messung im Browser

## Comments

- 27.12.2026, Projektleitung: Freigegeben, mit dem Push von 264. Das Kriterium zum Prozentwert am Knopf aus 241 gilt damit nicht mehr.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 3 belegt. Offen: 4: Größe und Mitte nicht gemessen. 1, 2: Bilder.
