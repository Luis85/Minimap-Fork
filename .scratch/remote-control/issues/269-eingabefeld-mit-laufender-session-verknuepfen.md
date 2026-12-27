---
stage: verify
---

# 269: Von jeder Seite aus in eine laufende Session schreiben

**What to build:** Außerhalb eines Chats lässt sich das Eingabefeld mit einer laufenden Session verknüpfen. Der Nutzer schreibt ihr dann von jeder Seite, sieht ihren Stand in zwei Zeilen und bleibt, wo er ist.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-079 · Verwandt: 52 (Eingabefeld auf jeder Seite), 268 (Agent im neuen Chat), 251 (wartende Nachrichten), 262 (Senden am Ende eines Laufs), 253 (Agent schreibt einer Session)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: „Der neue chat composer braucht auch einen switch um eine laufende session zu adressieren. Use case: ich bin auf der settingsseite und möchte der feedback session etwas mitteilen, möchte aber nicht die aktuelle seite verlassen. Der composer ist dann mit dieser session verknüpft bis ich die verknüpfung wieder löse. Der composer hat eine zweizeilige ansicht des chats […] von dort kann der user wieder direkt zum chat gehen. Er kann aber weiterhin von jeder seite antworten ohne den chat zu öffnen.“

**Nutzen:** Beobachtungen gehen dort weg, wo sie entstehen. Der Nutzer verliert weder die Seite noch den Gedanken.

## Befund

**Belegt** (nur gelesen):

- Unter den Listen, auch unter den Einstellungen, steht schon ein Eingabefeld (`ListStart.vue`). Es beginnt immer einen neuen Chat, und die Seite wechselt danach dorthin.
- Senden, Warten auf das Ende eines Laufs und der Stand einer Session stecken in `useSession`. Das lebt nur, solange der Chat offen ist.
- Berichte, Tickets, Agenten und die Startseite haben kein Eingabefeld. Unter einem Pull Request beginnt es einen Chat zu diesem, unter der Inbox eine Unterhaltung.
- Nicht abgeschickte Texte liegen schon je Session (`use-drafts.ts`).

## Vorschlag

- **Umschalten:** Im Eingabefeld steht „Neuer Chat“ oder der Name der Session. Ein Tipp öffnet die Liste der Sessions, zuletzt benutzte zuerst, mit Suche.
- **Verknüpft:** Über dem Text stehen zwei Zeilen: oben Name und Stand der Session, darunter der Anfang ihrer letzten Nachricht. Ein Tipp öffnet den Chat, ein Knopf daneben löst die Verknüpfung.
- **Agent, Modell und Ordner** fehlen dann, denn sie gehören zum neuen Chat.

## Abnahmekriterien

- [x] Aus dem Eingabefeld außerhalb eines Chats lässt sich eine Session wählen, die Nachrichten annimmt. Andere stehen mit Grund da oder fehlen.
  - Prüfung: standard · Komponententest
- [x] Die Verknüpfung gilt auf allen Seiten und übersteht Seitenwechsel und Neuladen, bis der Nutzer sie löst.
  - Prüfung: standard · Komponententest je Seite, Neuladen
- [x] Verknüpft steht das Eingabefeld auf jeder Seite außerhalb eines Chats, auch unter Startseite, Berichten, Tickets und Agenten. Unter Pull Request und Inbox geht die Verknüpfung vor; gelöst gilt dort wieder das Bisherige.
  - Prüfung: standard · Komponententest je Seite
- [x] Senden lässt Seite und Rollstelle, wie sie sind. Die Nachricht kommt genau einmal in der gewählten Session an.
  - Prüfung: critical · Komponententest und Test am Hauptprozess
- [x] Vor dem Senden ist immer zu sehen, wohin die Nachricht geht. Ein Wechsel des Ziels nimmt den Text nicht ungefragt mit.
  - Prüfung: critical · Komponententest
- [x] Die zwei Zeilen zeigen Name, Stand und letzte Nachricht und folgen der Session. Sie bleiben auch bei langem Text und auf 320 Pixel Breite zwei Zeilen.
  - Prüfung: standard · Komponententest, Bilder bei 320 und 390 Pixel
- [x] Ein Tipp auf die zwei Zeilen öffnet den Chat; zurück führt auf die vorige Seite.
  - Prüfung: standard · Komponententest
- [x] Arbeitet die Session gerade, wartet die Nachricht wie im Chat, und das ist zu sehen. Schlägt das Senden fehl, bleibt der Text mit Grund stehen.
  - Prüfung: critical · Komponententest je Fall
- [x] Wartet die Session auf eine Freigabe oder Antwort, sagen es die zwei Zeilen und führen in den Chat. Freigegeben wird nur dort.
  - Prüfung: critical · Komponententest
- [x] Wird die Session beendet, archiviert oder ihr Projekt geschlossen, nennt das Feld den Grund und behält den Text. Die Nachricht geht nie an ein anderes Ziel.
  - Prüfung: critical · Komponententest je Fall
- [x] In einem offenen Chat schreibt das Eingabefeld immer in diesen Chat; die Verknüpfung ruht so lange.
  - Prüfung: critical · Komponententest
- [ ] Eingabefeld, zwei Zeilen, Navigation und Tastatur verdecken einander am iPhone nicht.
  - Prüfung: review · am iPhone · Nutzer

## Comments

- 27.12.2026, Feedback: Annahmen: Es gibt eine Verknüpfung je Gerät, nicht je Seite. „Laufend“ heißt nicht beendet, auch wenn der Agent gerade ruht. Ein neuer Chat öffnet sich nach dem Senden weiter wie heute.
- 27.12.2026, Projektleitung: Freigegeben, nach 265 und 264 und vor 256, mit eigenem Push. Die Annahmen gelten. Das Senden nutzt denselben Weg wie der offene Chat (`useSession`), keinen zweiten. Alle kritischen Kriterien brauchen ihren Test vor dem Push.
- 27.12.2026, Umsetzung: Gebaut. Eine Leiste zwischen Ansicht und Navigation (`components/target/TargetDock.vue`) nutzt `useSession` wie der offene Chat und bleibt beim Seitenwechsel stehen. Belege: `Target.test.ts` (28 Fälle, alle kritischen Kriterien), genau einmal am Hauptprozess: `message-moment.test.ts` („Doppeltipp, Abriss und Ende des Laufs zugleich“), Bilder bei 390, 320 und 1100 Pixel. **Mit behoben:** Riss die Verbindung beim Senden ab, hätte ein erneutes Senden aus einer anderen Ansicht derselben Session eine zweite Nachricht erzeugt; die Kennung der offenen Nachricht gilt jetzt für die ganze Seite.
- 27.12.2026, Umsetzung, zwei Folgen: (1) Unter einer Frage des Autopiloten oder der Inbox steht, solange verknüpft ist, **Antworten**; der Knopf löst die Verknüpfung, danach steht dort das bisherige Feld. (2) Ein Gerät ohne das Recht **Sessions starten** hat außerhalb eines Chats kein Eingabefeld und kann deshalb auch keine Session verknüpfen.
- 27.12.2026, Umsetzung: `Entwurf grün` auf `f5016e1bd7` (Lauf 52119375302). Offen ist nur der Blick am iPhone.
