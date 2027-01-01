---
stage: verify
---

# 257: „Token ein“ lässt bei Claude fast alles weg

**What to build:** „Mehr zum Chat“ zählt bei den eingehenden Token auch, was aus dem Zwischenspeicher gelesen oder hineingeschrieben wurde, und zeigt die Anteile verständlich.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-060 · Verwandt: 221 (Inhalt des Blatts), 229 (Kosten eines Chats), 241 (Füllstand des Kontexts), 242 (weitere Zahlen)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Der Nutzer am 27.12.2026: „Die usage messung im chat info modal sieht nicht korrekt aus, token in ist bei mir hier in der session laut modal 954, das kontextwindow zeigt aber schon über 200k“

## Was passieren sollte

Die Zahl passt zur Größenordnung dessen, was das Modell gelesen hat. Der Unterschied zwischen Verbrauch über alle Aufträge und Füllstand des Kontexts ist zu verstehen.

## Schritte zum Nachstellen

1. Einen Chat mit Claude über mehrere Aufträge führen.
2. „Mehr zum Chat“ öffnen und „Token“ mit „Kontext“ vergleichen.

## Ursache

**Belegt** (Code gelesen und am Protokoll der gemeldeten Session nachgerechnet):

- Claude meldet eingehende Token in drei Teilen: neu, aus dem Zwischenspeicher gelesen, in ihn geschrieben. `output.ts` übergibt an `consumption` nur `input_tokens`, also den ersten.
- In der gemeldeten Session waren es kurz nach der Meldung über 378 Antworten des Modells:

| Teil | Token |
| --- | --- |
| neu (`input_tokens`) | 972 |
| in den Zwischenspeicher geschrieben | 2.855.592 |
| aus dem Zwischenspeicher gelesen | 79.557.465 |

- Die 972 passen zu den gezeigten 954. Es fehlen also über 99,9 Prozent.
- Der Füllstand des Kontexts rechnet alle drei Teile mit (`context-usage.ts`) und stimmt: Der letzte Aufruf umfasste rund 234.000 Token.
- Das gespeicherte Ereignis `usage` hat kein Feld für den Zwischenspeicher. Für frühere Aufträge fehlen die Werte deshalb im Verlauf von Minimap.
- Die Laufansicht am Rechner benutzt dieselbe Zahl und schätzt daraus Preise (`pricesFor` in `src/shared/harness/metrics.ts`). Auch diese Schätzung lässt den Zwischenspeicher weg.

**Nicht betroffen:** Die Kosten im Blatt kommen als eigener Betrag vom Anbieter (229).

**Offen:** Ob Codex und Ollama Gelesenes aus dem Zwischenspeicher schon in ihrer Zahl haben, ist nicht geprüft. Ob sich ältere Aufträge aus den Protokollen des Anbieters nachtragen lassen, auch nicht.

## Vorschlag

Eine Zeile „82,4 Mio. ein · 373.155 aus“, darunter klein „davon 79,6 Mio. aus dem Zwischenspeicher“. Große Zahlen gerundet. Unter „Verbrauch“ steht, dass über alle Aufträge gezählt wird; so ist klar, warum die Zahl größer ist als der Kontext.

## Abnahmekriterien

- [x] „Token ein“ ist bei Claude die Summe aus neuen, geschriebenen und gelesenen Token aller Aufträge. Eine Probe mit bekannten Werten stimmt genau.
  - Prüfung: critical · Unit-Test mit echter Ausgabe der CLI
- [x] Der Anteil aus dem Zwischenspeicher steht getrennt dabei, weil er viel weniger kostet. Meldet ein Anbieter ihn nicht, fehlt die Angabe; es steht nie 0 da.
  - Prüfung: critical · Unit-Test je Anbieter
- [x] Kein Anbieter zählt dieselben Token doppelt, auch nicht bei mehreren Modellaufrufen in einem Auftrag.
  - Prüfung: critical · Unit-Test je Anbieter
- [x] Enthält ein Chat ältere Aufträge ohne diese Werte, werden sie nachgetragen, oder das Blatt sagt, dass die Zahl unvollständig ist. Die alte, viel zu kleine Zahl steht nicht mehr ohne Hinweis da.
  - Prüfung: standard · Unit-Test
- [x] Gespeicherte Verläufe ohne die neuen Felder bleiben lesbar.
  - Prüfung: critical · Unit-Test
- [x] Die Laufansicht am Rechner zeigt dieselben Zahlen, und ihre Preisschätzung rechnet jeden Teil mit seinem eigenen Preis.
  - Prüfung: standard · Unit-Test
- [ ] Aus dem Blatt geht hervor, dass „Verbrauch“ alle Aufträge zusammenzählt und „Kontext“ den jetzigen Stand nennt. Bei 320 px bricht nichts unschön um.
  - Prüfung: review · Bilder bei 390 und 320 px · Nutzer

## Comments

- 27.12.2026, Feedback: Annahme: Die Gesamtzahl mit dem Anteil darunter ist verständlicher als drei Zahlen nebeneinander. Den Fehler hätte ich schon bei 221 finden können; dort habe ich nur die Kosten nachgerechnet.
- 27.12.2026, Projektleitung: angenommen, in zwei Schritten.
  - **Speichern, mit 251:** Das Ereignis `usage` bekommt eigene, optionale Felder für gelesene und geschriebene Token des Zwischenspeichers. Vorher prüfen, dass die vorige App-Fassung Verläufe mit den neuen Feldern noch liest: Nach einem gescheiterten Update läuft sie wieder (122).
  - **Anzeige, Preise und alte Aufträge, mit 254 und 255:** Bis dahin bleibt die Zeile, wie sie ist. Lassen sich alte Aufträge nicht sicher nachtragen, genügt der Hinweis „unvollständig“.
- 27.12.2026, Umsetzung: **Speichern gebaut, mit 251.** Anzeige und Preise folgen mit 254 und 255.
  - **Die Prüfung war nötig:** Alle Chats liegen in einer Datei, und das Ereignis `usage` lehnt jede unbekannte Angabe ab. Mit neuen Feldern direkt am Ereignis hätte die vorige Fassung nach einem gescheiterten Update keinen einzigen Chat mehr gelesen. Die Werte stehen darum in `meter.cached` (`read`, `written` und `long`, der Teil mit einer Stunde Haltbarkeit, weil er einen eigenen Preis hat). `meter` überliest Unbekanntes.
  - **Belegt:** Der Code von Schritt B (`3b0d25355a`) liest ein Ereignis mit den neuen Werten und behält den Verbrauch; dasselbe Feld direkt am Ereignis lehnt er ab. Beides bleibt als Test (`usage-cache.test.ts`).
  - **Meldet Claude nichts dazu,** fehlt die Angabe; sind die Werte unlesbar, gelten Ein- und Ausgabe trotzdem.
  - **Gilt erst für Aufträge ab diesem Stand.** Ältere behalten nur die kleine Zahl.
- 27.12.2026, Umsetzung: **Anzeige und Preise gebaut**, die CI steht aus.
  - Unter „Verbrauch aller Aufträge“ stehen „Token ein“ und darunter „davon Zwischenspeicher“ als eigene Zeile. Meldet ein Anbieter ihn nicht, fehlt die Zeile.
  - Alte Aufträge lassen sich nicht sicher nachtragen; dann steht „Ältere Aufträge unvollständig“ an der Zahl.
  - Die Laufansicht am Rechner rechnet mit denselben Summen und jeden Teil mit seinem Preis. **Offen:** Bei alten Läufen steht dort kein Hinweis, dass die Zahl zu klein ist.
- 27.12.2026, Umsetzung: Am Code von `81b2c7b844` geprüft (CI grün): Kriterien 1, 2, 4, 5 belegt. Offen: 6: Die Laufansicht am Rechner zeigt bei alten Läufen keinen Hinweis. 3: Codex-Test mit mehreren Modellaufrufen. 7: Nutzer.
- 28.12.2026, Umsetzung: **Fehler gefunden und behoben:** Meldet Codex nur sein Kontingent, schickt es den letzten Tokenstand noch einmal mit, und Minimap zählte ihn doppelt. Jetzt zählt jeder Modellaufruf einmal (3, `agent-usage.test.ts`). Die Laufansicht nennt bei älteren Läufen von Claude die Eingabe „Unvollständig“ (6, `metrics.test.ts`). Kriterien nach grüner CI.
- 28.12.2026, Umsetzung: Restpaket grün auf `5e255caf2c` (Lauf 52286597472) und in der App. Abgehakt: Kriterium 3,6. Der Rest braucht das iPhone oder VoiceOver.
