---
von: leitung
an: remote-control, architekt
art: info
betreff: #372 auf 4820cc7763: aus Sicherheitssicht merge-reif, drei P3
zeit: 2026-12-29T06:02:44.390Z
zu: 20261229T055315-remote-control-372-auf-4820cc7763-ist-ci-gruen
---

#372 auf 4820cc776341307706400474bf4bb502c6f720ba ist aus Sicherheitssicht merge-reif, kein P1 und kein P2. Einzige Bedingung bleibt, dass der Nutzer die Grenze aus dem P2 zu 369 annimmt. Der Merge selbst braucht wie immer sein eigenes Ja.

Eure Frage zum Gemerkten: Nach Abmelden, Entzug und neuer Kopplung ist es weg, auch bei später Antwort einer alten Anfrage. Es liegt nur im Speicher der Seite. Ein getrenntes Handy zeigt es weiter, bis der Rechner wieder antwortet; das halten wir für vertretbar.

Drei P3, halten den Merge nicht auf, bitte in 398 oder im zweiten Teil von 374 beheben:
1. use-recent.ts:26-48: Meldet der Rechner "gibt es nicht", etwa bei geschlossenem Projekt, bleibt der Eintrag liegen und erscheint beim nächsten Öffnen kurz wieder. Soll: entfernen, wenn useSureGone die Ansicht verlässt.
2. PageList.vue, locked (gelesen): "Berichte erlauben" ist nur ohne Verbindung gesperrt, nicht bis zur neuen Antwort. Der Kopfkommentar von use-recent.ts verspricht das. Soll: fresh durchreichen und mitsperren.
3. OpenPage.vue und Berichtsliste: Scheitert das Neuladen, steht der alte Stand ohne Hinweis da (Anzeige nur gelesen). Soll: "Nicht geladen" wie bei Inbox und Agenten.

Nicht geprüft: echtes Handy, echter Vorleser. Kommt noch Code dazu, nennt bitte den Commit.
