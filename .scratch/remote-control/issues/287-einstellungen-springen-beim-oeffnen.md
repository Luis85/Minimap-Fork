---
stage: verify
---

# 287: Die Einstellungen springen beim Öffnen nicht mehr

**What to build:** Die Seite „Einstellungen“ steht beim Öffnen sofort an ihrem Platz. Was der Rechner nachliefert, verschiebt nichts.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-095 · Verwandt: 45 (Vorgaben je Gerät), 122 (Update in den Einstellungen), 136, 218, 284

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Der Nutzer: „beim öffnen der settingspage springt das layout“.

## Was passieren sollte

Alles, was auf der Seite steht, bleibt vom ersten Bild an an derselben Stelle. Angaben, die noch fehlen, füllen einen Platz, der schon da ist.

## Schritte zum Nachstellen

1. Am Handy eine andere Ansicht öffnen, etwa die Chats.
2. Unten „Einstellungen“ antippen und auf „Mitteilungen“ und den Kasten mit den Angaben zum Gerät achten.

## Ursache

**Belegt** (Code gelesen, nicht am Gerät gemessen):

- Der Abschnitt „Neue Chats“ steht oben unter „Dieses Gerät“. `StartDefaults.vue` zeigt ihn erst, wenn das Angebot des Rechners da ist (`v-if="shown"`); bis dahin ist dort nichts. Danach schiebt er alles darunter um seine ganze Höhe nach unten.
- `use-offer.ts` fragt dafür zweimal nacheinander, erst die Projekte, dann das Angebot. Es merkt sich nichts: Jedes Öffnen beginnt wieder leer.
- `UpdateNews.vue` ergänzt nach seiner Antwort bis zu drei Zeilen im Kasten. Das betrifft nur, wer ein gescheitertes oder angehaltenes Update hat.

**Vermutet:** Der erste Punkt ist der gemeldete Sprung. Er sollte bei jedem Öffnen auftreten, bei langsamer Verbindung später und deutlicher.

## Abnahmekriterien

- [ ] Vom ersten Bild bis fünf Sekunden nach dem Öffnen bewegt sich keine sichtbare Zeile der Einstellungen um mehr als 1 px, auch wenn der Rechner erst nach zwei Sekunden antwortet.
  - Prüfung: standard · Test im Browser bei 390 und 320 px, mit verzögerter Antwort · Nutzer
- [x] Das gilt beim ersten Öffnen nach dem Neuladen und bei jedem weiteren. Ab dem zweiten stehen die zuletzt bekannten Werte sofort da und werden still aufgefrischt.
  - Prüfung: standard · Komponententest
- [x] Solange Werte fehlen, stehen die Beschriftungen da, die Auswahlen sind gesperrt, und Vorleser erfahren, dass geladen wird. Ein veralteter Wert lässt sich nicht als Vorgabe speichern.
  - Prüfung: critical · Komponententest
- [x] Antwortet der Rechner nicht oder gibt es kein offenes Projekt, bleibt der Platz stehen und nennt den Grund, ohne zu springen.
  - Prüfung: standard · Komponententest
- [x] Fehlt das Recht, Sessions zu starten, fehlt der Abschnitt von Anfang an, ohne leeren Platz.
  - Prüfung: standard · Komponententest
- [x] Meldungen zu einem Update verschieben nichts, was darüber steht oder was man gerade antippen will.
  - Prüfung: standard · Komponententest
- [x] Wer zurückkommt, steht an der gemerkten Stelle der Seite (201).
  - Prüfung: standard · vorhandene Tests

## Comments

- 27.12.2026, Feedback: Gemeint sein könnte auch ein Sprung des Kopfs oder der unteren Leiste. Dafür fand sich im Code dieser Seite kein Anlass; falls der Nutzer das meint, ergänze ich es.
- 27.12.2026, Projektleitung: Freigegeben, als Erstes nach der Pause, zusammen mit 284; beide nutzen die Vorgaben für neue Chats.
- 27.12.2026, Umsetzung: Gebaut. Im Browser gemessen, mit einer Antwort des Rechners erst nach zwei Sekunden, über fünf Sekunden, beim ersten und zweiten Öffnen: vorher bis zu 370 px (390 px breit) und 473 px (320 px breit), jetzt 0 px, auch auf Englisch. Bild: `../bilder/287-beim-laden.png`.
- 27.12.2026, Umsetzung: Gepusht mit `9ae1fc5d24`, Lauf 52170182108 im zweiten Versuch grün, die App läuft darauf. Im ersten Versuch scheiterten zwei Fälle zu Workspaces, die einzeln wiederholt grün waren. Offen: der Blick des Nutzers aufs erste Kriterium (gemessen ist es) und ein eigener Komponententest für die Meldungen zu einem Update.
- 28.12.2026, Umsetzung: Fehlender Test ergänzt (`UpdateNews.test.ts`): Eine Meldung zum Update kommt ganz unten dazu, alles darüber bleibt stehen (6). Kriterien nach grüner CI.
- 28.12.2026, Umsetzung: Restpaket grün auf `5e255caf2c` (Lauf 52286597472) und in der App. Abgehakt: Kriterium 6. Der Rest braucht das iPhone oder VoiceOver.
