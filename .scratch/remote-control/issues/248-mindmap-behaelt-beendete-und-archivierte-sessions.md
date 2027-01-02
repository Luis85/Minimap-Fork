# 248: Die Mindmap behält beendete und archivierte Sessions

**What to build:** In der Mindmap einer Session bleibt der ganze Gesprächsbaum stehen. Beendete und archivierte Sessions sind ausgegraut, aber lesbar, und behalten Platz, Verbindungen und Angaben.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-052 · Verwandt: 67 (Gesprächsbaum), 71 (Mindmap), 203 (Ursprung und Zweige in der Übersicht), 133 (Liste der Chats)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 27.12.2026: „eine beendete oder archivierte session soll nicht aus der session mindmap verschwinden. Wir wollen auf der Session Mindmap alle informationen behalten, dort können sie dann ausgegraut sein“

**Nutzen:** Die Mindmap zeigt, wie ein Ergebnis entstand. Aufräumen in der Liste kostet diesen Überblick nicht mehr.

## Befund

**Belegt** (nur gelesen):

- Die Karte entsteht am Handy allein aus den Zeilen der Session-Liste (`MindMap.vue`, `sessions/tree.ts`).
- Archivierte Sessions und solche mit entferntem Worktree schickt der Rechner nicht ans Handy (`visible` in `src/shared/remote/rows.ts`). Sie fehlen deshalb auch in der Karte.
- Als Vorgänger zählt nur, was in der Liste steht (`originsIn`). Fehlt ein Ursprung, wird sein Zweig zur eigenen Wurzel, und der Baum zerfällt.
- Beendete Chats im Gesprächsbaum bleiben sichtbar, der Rechner meldet sie aber als frei (`goesOn` in `resting.ts`, `chatOf` in `visible-sessions.ts`). In der Karte sind sie nicht als beendet zu erkennen.
- Der Rechner kennt archivierte Chats samt Herkunft weiter (`relations` in `native-sessions.ts`).

**Vermutet:** Die Karte braucht eine eigene Abfrage des ganzen Baums. Archivierte in die gewöhnliche Liste aufzunehmen, würde sie auch dort und in den Zählern zeigen.

## Abnahmekriterien

- [ ] Wird eine Session beendet oder archiviert, bleibt ihr Knoten an seinem Platz in der Karte, mit Titel, Kernaussage und, falls vorhanden, der Nummer des Pull Requests. Das gilt auch nach einem Neustart der App und bei entferntem Worktree.
  - Prüfung: standard · Integrationstest über Rechner und Handyseite
- [ ] Alle Verbindungen bleiben. Ist ein Ursprung in der Mitte oder am Anfang archiviert, bleibt es ein Baum, von jedem seiner Chats aus geöffnet.
  - Prüfung: standard · Unit-Test
- [ ] Beendete und archivierte Knoten sind ausgegraut und nennen ihren Stand als Wort, „Beendet“ oder „Archiviert“, auch für Vorleser. Ihr Text bleibt in Hell und Dunkel gut lesbar (Kontrast mindestens 4,5:1).
  - Prüfung: review · Komponententest, Kontrastmessung · Nutzer
- [ ] Antippen öffnet den Verlauf. Eine archivierte Session öffnet nur zum Lesen, mit „Wiederherstellen“; Öffnen allein ändert ihren Stand nicht. Eine beendete lässt sich fortsetzen wie heute.
  - Prüfung: standard · Integrationstest
- [ ] Liste, Zähler, Filter und Benachrichtigungen bleiben, wie sie sind: Archivierte Sessions erscheinen dort nicht.
  - Prüfung: standard · Integrationstest
- [ ] Das Handy bekommt archivierte Sessions nur aus dem Baum des geöffneten Chats und nur aus Projekten, die es sehen darf. Ohne Berechtigung antwortet der Rechner wie bei einer unbekannten Session.
  - Prüfung: critical · Test der Berechtigungen am Rechner
- [ ] Beim Zusammenführen sind archivierte Knoten nicht wählbar, und der Grund steht dabei. Beendete sind wählbar wie heute.
  - Prüfung: standard · Komponententest
- [ ] Ein Baum mit 100 Sessions, davon 80 archiviert, lässt sich am iPhone flüssig verschieben.
  - Prüfung: review · am iPhone · manual

## Comments

- 27.12.2026, Feedback: Annahmen: „Ausgegraut“ heißt zurückgenommen, aber lesbar. Archivierte sind beim Zusammenführen erst nach dem Wiederherstellen wählbar. Gemeint ist die Mindmap am Handy; am Rechner habe ich keine gefunden, die zu ändern wäre. Eine Probe am iPhone vor dem Bau ist nicht nötig, weil nichts vom Verhalten von iOS abhängt.
- 27.12.2026, Projektleitung: angenommen, die Annahmen gelten. Bauen nach Schritt C und nach dem ersten Serverversuch (145 bis 147), eigener Push. Zwei Vorgaben: Die Abfrage des ganzen Baums so schneiden, dass die Karte aus #385 (ein Baum mit Liste und Karte) sie übernehmen kann. „Wiederherstellen“ verlangt dasselbe Recht wie Archivieren am Handy; ohne das Recht fehlt der Knopf.
