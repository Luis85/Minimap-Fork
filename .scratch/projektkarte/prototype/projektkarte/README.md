# Clickdummy: Projektkarte

Erste Runde zu [projektkarte/01](../../issues/01-clickdummy-projektkarte.md). Spec: [spec.md](../../spec.md).

```
npm run clickdummy -- projektkarte/projektkarte
npm run clickdummy:build -- projektkarte/projektkarte   # dist/clickdummy.html, öffnet über file:///
```

## Zustände (Hash)

| Hash | Was |
|---|---|
| `#uebersicht` | Übersicht: Spalten Idee, Feature, Stand; das Feature trägt „n braucht dich“ oder „n offen“ |
| `#nah` | Nah: Idee als Kopf ihrer Bahn, Spalten Feature, Ticket, Session, Worktree, Pull Request |
| `#herkunft` | Nah mit gewählter abgezweigter Codex-Session: Herkunft und Folgen hell, Rest leiser, Linien nur dafür, Details rechts |
| `#braucht-dich` | Nah, gewählt die erste Session, die dich braucht |
| `#liste` | dieselben Daten als Baumtabelle |

Randfälle: `&leer`, `&lange-namen`. Last: `&last` (24 Features, eines mit zwölf Tickets, über 150 Sessions). Sprache: `&lang=en`.

## Bedienen

- Tab führt in die Karte (ein Tabstopp). Pfeil links: Herkunft, rechts: erste Folge, hoch/runter: in der Spalte. Enter oder Leertaste wählt, Esc hebt auf.
- `+`/`-` oder die Knöpfe zoomen. `N` oder „n brauchen dich“ springt reihum zur nächsten Session, die dich braucht.
- Die Übersicht unten links ist die Minimap der Karte: eine Zeile je Bahn (Idee), mit „braucht dich“ oder „läuft“ als Wort; das Sichtfenster ist eine getönte Fläche, gemessen an den Bahnen. Ein Klick springt ohne Schwenk. Passt die Karte in die Sicht, fehlt sie.
- In Nah bleiben Kopf der Bahn, Feature und Ticket beim Bildlauf oben stehen. Unter 760 px liegen die Details unten.
- Liste: Pfeile hoch/runter, rechts auf/hinein, links zu/hinaus, Enter wählt. Auswahl gilt in Karte und Liste.

## Echt und erfunden

- Echt: Stile, Tokens, `.page`, `.segmented`, `.button`, `AppIcon`, die Wörter für den Status einer Session (`m().status.session`, `sessionCount`).
- Erfunden: die Daten (`daten.ts`), der Entwurf des Katalogs (`texte.ts`, zieht beim Bau nach `src/shared/i18n/*/project-map.ts`), Layout und Herkunft (`karte.ts`). Es gibt noch keinen Vertrag `project-map.*`; die Karte liest keine Antworten der Beispieldaten.
- Die Seite steht allein, ohne Fenster, Ribbon und Statusleiste der App (ein neuer Ribbon-Bereich bräuchte Code der App). „Öffnen“ tut nichts.

## Gesehen und nicht gesehen

Im Browser durchgeklickt: Übersicht, Nah, Herkunft, Liste bei 1211 px. Runde 2 mit Playwright gemessen bei 1280 und 700 px, auch `#last` mitten im Bildlauf ([Critique](../../research/projektkarte/critique-runde-1.md)). Nicht geprüft: Screenreader.
