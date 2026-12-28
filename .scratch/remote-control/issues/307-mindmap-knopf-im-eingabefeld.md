---
stage: verify
---

# 307: Der Mindmap-Knopf sitzt im Eingabefeld, in der Mindmap führt er zurück

**What to build:** Der Knopf zur Mindmap zieht vom Kopf des Chats in dessen Eingabefeld. Im Eingabefeld der Mindmap steht an derselben Stelle der Weg zurück in den Chat.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-111 · Verwandt: 274 (Knopf im Kopf), 308, 71 (Mindmap), 270 und 277 (PR-Knopf), 283 (nur Symbole), 288 (Eingabefeld als Beschreibung), 306

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer: „der minimap button im chat view muss in den composer des chats. Im minimap composer ist dann der weg zurück zum chat“

**Nutzen:** Hin und zurück geht mit dem Daumen an einer Stelle, und der Titel im Kopf bekommt wieder Platz.

## Befund

**Belegt** (nur gelesen):

- Der Knopf steht seit 274 im Kopf (`SessionHeader.vue`, `MapButton.vue`), sobald ein Gespräch mindestens zwei Chats hat. Offen war dort noch, ob der Titel bei 320 Pixel neben drei Knöpfen genügt; mit diesem Ticket sind es wieder zwei.
- Das Eingabefeld des Chats hat rechts schon einen Platz für Knöpfe, dort sitzt „PR erstellen“ (`ComposeDock.vue`, `PullButton.vue`).
- Das Eingabefeld der Mindmap (`MindMap.vue`) hat dort nichts. Zurück geht es heute über den Pfeil im Kopf. Ohne das Recht, Chats zu beginnen, fehlt das Feld ganz.
- Nicht jeder Chat hat ein Eingabefeld, etwa wenn er nur lesbar ist oder eine Frage offen steht. Dort bleibt der Eintrag im Menü „⋯“.

## Abnahmekriterien

- [x] Hat das Gespräch mindestens zwei Chats, steht der Knopf im Eingabefeld des Chats, in Ruhe und beim Schreiben. Im Kopf des Chats steht er nicht mehr.
  - Prüfung: standard · Komponententest · Nutzer
- [x] Im Eingabefeld der Mindmap steht an derselben Stelle ein Knopf mit Chat-Symbol. Er führt in den Chat, aus dem man kam; mit 308 in die Session, die auf der Karte aktiv ist.
  - Prüfung: standard · Komponententest · Nutzer
- [x] Mehrmals hin und her füllt den Verlauf nicht: „Zurück“ führt danach aus dem Chat zur Liste, nicht durch alle Wechsel.
  - Prüfung: critical · Komponententest
- [ ] Angefangener Text bleibt in beiden Feldern je für sich stehen, und der Chat zeigt wieder dieselbe Leseposition.
  - Prüfung: critical · Komponententest
- [ ] Ist der Chat allein, fehlt der Knopf ohne Lücke. Fehlt ein Eingabefeld, geht der Weg über das Menü „⋯“ und in der Mindmap über den Pfeil im Kopf; beide bleiben.
  - Prüfung: standard · Komponententest je Fall
- [ ] Bei 320 und 390 Pixel passen Mindmap, „PR erstellen“ mit Zahl, Berechtigung und Senden nebeneinander, jedes Ziel 44 Pixel groß. Der Platzhalter bleibt lesbar.
  - Prüfung: critical · Test im Browser, der misst · Nutzer
- [x] Beim Zusammenführen in der Mindmap bleibt „Abbrechen“ der Weg aus der Auswahl; der Knopf zum Chat fehlt solange.
  - Prüfung: standard · Komponententest
- [x] Pull Request und Ticket behalten ihren Knopf im Kopf.
  - Prüfung: standard · vorhandene Tests
- [x] Vorleser hören „Mindmap, … Chats“ und „Zurück zum Chat“ mit dessen Titel.
  - Prüfung: standard · Komponententest

## Comments

- 27.12.2026, Feedback: Annahmen: „Minimap“ meint die Mindmap, wie in FB-083. Der Pfeil im Kopf der Mindmap bleibt, weil die Wischgeste denselben Weg nimmt. Pull Request und Ticket nannte der Nutzer nicht.
- 27.12.2026, Projektleitung: Freigegeben, zusammen mit 283 nach 288: Beide ändern die Knöpfe im Eingabefeld, und mit 288 ist der Platz dafür einmal beschrieben. Die Lage des Knopfs richtet sich nach der gewählten Fassung a. Damit ist die offene Frage zur Titelbreite aus 274 erledigt; bitte dort vermerken. Ein Bild bei 320 und 390 Pixel, mit und ohne Mindmap-Knopf, gehört zum Bericht.
- 28.12.2026, Umsetzung: Gebaut, Bild `bilder/307-weg-zur-mindmap.png` (390 und 320 px, mit und ohne Knopf). Der Knopf sitzt in beiden Feldern direkt neben dem Plus, nicht bei „PR erstellen“: Neben „Abzweigen“ mit seinem Wort läge er rechts jedes Mal woanders. Hin und her füllt den Verlauf nicht, beide Texte bleiben stehen. Kam man vom Pull Request in die Mindmap, öffnet er den Chat, an dem sie steht; der Pfeil im Kopf führt zurück zum Pull Request. Kriterien nach grüner CI.
- 28.12.2026, Umsetzung: CI grün auf `2565267405` (Lauf 52300764789), läuft in der App. Belegt durch `MapButton.test.ts`. Offen: 2 (kommt mit 308 ganz), 4 (Leseposition), 5 (Weg ohne Eingabefeld) und 6 (am Gerät ansehen).
- 28.12.2026, Umsetzung: Kriterium 2 mit 308 ganz erfüllt: Der Knopf führt in die aktive Session (`MapDock.test.ts`, grün auf `54edb03aa3`).
