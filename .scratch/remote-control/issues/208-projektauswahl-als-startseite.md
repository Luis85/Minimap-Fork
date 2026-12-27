---
stage: verify
---

# 208: Projektauswahl als Startseite mit Haus-Symbol

**What to build:** Remote Control öffnet mit einer Seite, auf der man das Projekt wählt. Ein Haus-Symbol ganz links in der Navigation führt jederzeit dorthin; der Projektschalter in den Einstellungen entfällt.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-011 · Verwandt: 83 (Projektumschalter), 37 (ein Weg zurück), 40 (Benachrichtigung führt ans Ziel), 123 (Hinweis auf neue Handyseite), 201 (Wischgesten)

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · ersetzt Entscheidung 95, ändert 36 und 45, behält 96

## Anlass

Vom Nutzer am 26.12.2026: „Wenn ich remote control öffne muss ich zuerst auf eine projektaudwahlseite kommen. Der Projektschalter in den settings soll entfallen. Dafür bekommen wir ein Haus Icon ganz links in der nav bar“

**Nutzen:** Man sieht sofort, in welchem Projekt man arbeitet, und wechselt es mit einem Tipper statt in den Einstellungen.

## Befund

**Belegt (im Code gelesen, Stand `9aed7895ed`):**

- Die Seite beginnt immer bei den Chats (`home()` in `src/renderer/src/phone/route.ts:9`); dorthin führt „Zurück“ zuletzt.
- Der Schalter steht als `ProjectSwitch.vue` in `SettingsView.vue`. Liste, Wahl, Öffnen geschlossener Projekte und Fehlergründe liegen getrennt davon in `use-projects.ts` und lassen sich weiterverwenden.
- Die Navigation (`TabBar.vue`) hat heute bis zu vier Einträge: Chats, Inbox, Pull Requests, Einstellungen. Mit dem Haus werden es fünf.
- Eine Benachrichtigung öffnet ihr Ziel direkt (`notice.ts`), und ein Neuladen stellt die letzte Ansicht wieder her (`place-store.ts`).

## Abnahmekriterien

- [ ] Wer Remote Control neu öffnet, sieht zuerst die Projektauswahl, auch wenn schon einmal ein Projekt gewählt war. Das zuletzt gewählte ist erkennbar.
  - Prüfung: standard · Komponententest, dazu am iPhone vom Homescreen · manual
- [x] Ein Tipper auf ein Projekt öffnet dessen Chats. Die Wahl gilt wie bisher für Chats, Inbox, Backlog, Agenten und neue Chats.
  - Prüfung: standard · Komponententest · manual
- [x] Das Haus steht ganz links in der Navigation, führt aus jedem Reiter zur Projektauswahl und ist dort als aktiv markiert. Angefangene Texte bleiben erhalten.
  - Prüfung: standard · Komponententest · manual
- [x] In den Einstellungen gibt es keinen Projektschalter mehr.
  - Prüfung: standard · Komponententest · manual
- [x] Ist ein Projekt gewählt, steht über Chats, Inbox und Backlog kein Projektfilter mehr. Nur unter „Alle Projekte“ gibt es ihn weiter. Die übrigen Filter, Gruppen und Sortierungen bleiben.
  - Prüfung: standard · Komponententest je Liste · manual
- [x] Offene Projekte stehen oben, geschlossene darunter unter „Nicht geöffnet“. Ein geschlossenes öffnet der Rechner beim Antippen; geht es nicht, steht der Grund da. Ohne das Recht „Sessions starten“ erscheinen geschlossene Projekte nicht, und Pfade nennt der Rechner nie.
  - Prüfung: critical · vorhandene Server- und Komponententests aus 83 angepasst · manual
- [x] An jedem offenen Projekt steht, wie viele Chats dich dort brauchen.
  - Prüfung: standard · Komponententest · manual
- [x] Der Weg über eine Benachrichtigung und das Neuladen nach einem Update führen weiter direkt ans Ziel oder an die letzte Stelle, nicht auf die Projektauswahl.
  - Prüfung: standard · Komponententest · manual
- [ ] „Zurück“ und die Wischgeste führen aus den Chats zur Projektauswahl und erst von dort aus der Seite.
  - Prüfung: standard · Komponententest, dazu am iPhone · manual
- [x] Laden, keine Verbindung und kein Projekt haben je einen verständlichen Zustand; einmal Gezeigtes bleibt dabei stehen.
  - Prüfung: standard · Komponententest · manual
- [ ] Mit fünf Einträgen ist die Navigation bei 390 und 320 px nicht abgeschnitten, auch auf Englisch; jedes Ziel misst mindestens 44 px, und das Haus hat einen Namen für Vorleser.
  - Prüfung: review · Bilder der Handyseite · manual

## Comments

- 26.12.2026, Feedback: Annahmen: „Alle Projekte“ bleibt als Eintrag auf der Auswahlseite. Die Seite erscheint auch bei nur einem Projekt. Die Zahl wartender Chats je Projekt ist ein Vorschlag.
- 26.12.2026, Projektleitung: angenommen, nach 210 und vor 84. Annahmen von Feedback gelten, solange der Nutzer nichts anderes sagt.
- 26.12.2026, Nutzer: „Der listen projektfilter kann auch weg von den projektseiten“. Neues Kriterium dazu. Annahme von Feedback: Unter „Alle Projekte“ bleibt der Filter, weil die Liste dort mehrere Projekte mischt.
- 26.12.2026, Umsetzung: Gebaut. Neu geöffnet beginnt die Seite mit „Projekte“; ein Tipper führt in die Chats. Das gewählte Projekt steht klein unter der Überschrift von Chats, Inbox und Backlog, dafür fehlt es in den Zeilen der Chats. Der Filter unter „Alle Projekte“ ist jetzt getrennt von der Wahl und endet mit der nächsten; bisher war beides dasselbe. Annahmen: Auf der Projektseite steht kein Eingabefeld, weil das Projekt dort erst gewählt wird. Ein Projekt, das der Rechner nicht mehr kennt, zeigt wie bisher alle. Bilder bei 390 und 320 px angesehen, auf Deutsch; jedes Ziel der Navigation ist mindestens 44 px breit. Tests: `Projects.test.ts`, `Place.test.ts`, `Swipe.test.ts`. Offen: Homescreen und Wischgeste am iPhone.
- 26.12.2026, Umsetzung: `Entwurf grün` für `1fef366408` ([Lauf 51989890113](https://github.com/MichaelKayos/Minimap/actions/runs/51989890113)), mit den betroffenen E2E-Tests. In der Prüfspalte. Offen bleiben Homescreen und Wischgeste am iPhone und die Bilder auf Englisch.
