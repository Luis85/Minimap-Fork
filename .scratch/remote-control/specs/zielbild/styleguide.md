# Styleguide

Wie Remote Control aussieht und spricht. Die Werte stehen im Theme für Nuxt UI ([`theme.css`](../../prototype/zielbild/theme.css), [`theme.mjs`](../../prototype/zielbild/theme.mjs)); der [Clickdummy](../../prototype/zielbild/README.md) zeigt sie unter `#styleguide` mit gemessenen Kontrasten. Die Farben kommen aus der Desktop-App ([DESIGN.md](../../../../DESIGN.md)), damit beide zusammengehören.

## Farben

Jede Farbe hat genau eine Aufgabe. Wer eine neue braucht, prüft zuerst, ob es ein neuer Stand ist.

| Rolle in Nuxt UI | Reihe | Wert | Wofür | Beispiel |
| --- | --- | --- | --- | --- |
| `primary` | sky-minimap | `#b7ceff` | die eine Hauptaktion, Links, Auswahl | „Einmal erlauben“ |
| `warning` | amber-minimap | `#f0bf78` | braucht dich, öffentlich, unklar | „braucht dich“, „alle, das Repository ist öffentlich“ |
| `info` | blue-minimap | `#a2bfff` | läuft gerade | „läuft“, „Autopilot arbeitet“ |
| `success` | green-minimap | `#83d6af` | bereit, fertig, erlaubt | „bereit“, „erledigt“ |
| `error` | red-minimap | `#ffa9ac` | gescheitert, unumkehrbar | „Prüfung rot“, „Archivieren“ |
| `neutral` | slate-minimap | `#a4afbf` | alles andere | „offen“, „Abbrechen“ |

Nuxt UI nimmt im dunklen Design die Stufe 400 einer Reihe; dort steht der Wert der App. Die übrigen Stufen sind abgeleitet.

| Fläche und Text | Wert | Wofür |
| --- | --- | --- |
| `bg-default` | `#111419` | Seite |
| `bg-muted` | `#15191f` | Karte, Code |
| `bg-elevated` | `#1a1f27` | Kasten, Eingabefeld, Zettel |
| `bg-accented` | `#242c36` | eigene Nachricht, gedrückte Zeile |
| `text-highlighted` | `#ffffff` | Titel |
| `text-default` | `#ebeff5` | Text |
| `text-muted` | `#a4afbf` | Nebenzeile |
| `text-dimmed` | `#8d98a9` | Platzhalter |

**Kontrast:** Text braucht mindestens 4,5 zu 1. Gemessen im Clickdummy am 26. Dezember 2026: Beispielcode auf der Seite 6,3, Platzhalter im Composer 7,5, Nebenzeile im Kasten 7,5, Text auf der Hauptaktion 9,9, alle Stände auf der Seite ab 10.

Ein helles Design gibt es noch nicht, wie in der heutigen Handyseite. Nuxt UI bringt den Weg dafür mit; es fehlen nur die Werte.

## Typografie

Inter, wie am Rechner, mit der Systemschrift als Ersatz. Pfade, Befehle und Kennungen stehen in der Festbreitenschrift.

| Größe | Wofür |
| --- | --- |
| 24 px, fett | die Überschrift beim Koppeln |
| 18 px, fett | Titel der Ansicht, Abschnitt in einem Dokument |
| 16 px | Text in Feldern; darunter vergrößert iOS die Seite beim Tippen |
| 15 px | Text, Knöpfe |
| 14 px | Nebenzeile, Hilfe |
| 12 px | nur Navigation und Zettel der Karte |

Ein Titel kürzt sich im Kopf nach einer Zeile, in Listen nach zwei. Der volle Titel steht in „Mehr“.

## Abstände und Ziele

- **Raster:** 4, 8, 12, 16 und 20 px. 8 zwischen Knöpfen, 12 am Rand der Fußleiste, 16 am Rand der Seite, 20 zwischen Abschnitten.
- **Ziele:** mindestens 44 mal 44 px, auch Haken und Schalter mit ihrer Beschriftung. Das Theme setzt es für alle Knöpfe und Felder. Beim Koppeln bleiben bei 320 px mit 16 px Seitenrand und 4 px Abstand je Ziffer mindestens 44 px Breite und 52 px Höhe. Einträge in Auswahllisten sind mindestens 44 px hoch.
- **Ecken:** Knöpfe rund, Felder und Kästen 7 bis 14 px, die Kapsel des bestehenden Handy-Composers 26 px.
- **Ränder des Geräts:** Oben und unten bleibt der Platz frei, den das Handy meldet (`safe-area-inset`). Was die heutige Seite am iPhone gelernt hat (Tickets 39, 50 und 209), gilt weiter und steckt nicht im Clickdummy.
- **Bewegung:** nur, wo etwas seinen Platz wechselt oder ein Blatt aufgeht. Wer Bewegung im System verringert, sieht keine.

## Symbole

Lucide, 20 px, 16 px in einer Zeile. Ein Symbol steht für immer dieselbe Sache:

| Symbol | Bedeutet |
| --- | --- |
| Sprechblase | Chat |
| Gabel mit Pfeil | Pull Request |
| Verzweigung | Zweig oder Git-Basis |
| Formen | Epic, Feature |
| Roboter | Agent, Autopilot |
| Auge | Watcher, zur Prüfung |
| Weltkugel | öffentlich |
| Schloss | lokal oder gesperrt |

Ein Knopf nur mit Symbol hat einen Namen für Vorleser und kommt nur vor, wo das Symbol eindeutig ist: Zurück, Senden, Mehr, Schließen, Kopieren, Zoomen. Sonst steht das Wort daneben.

## Stand

Ein Stand ist ein Wort, dazu ein Symbol und eine Farbe. Ohne Farbe bleibt er lesbar; `#styleguide` zeigt beides nebeneinander.

| Gegenstand | Wörter |
| --- | --- |
| Chat | braucht dich, läuft, bereit, beendet |
| Pull Request | braucht dich, Autopilot arbeitet, zur Prüfung, offen, abgeschlossen |
| Prüfungen | grün, rot, laufen, keine |
| Ticket | offen, in Arbeit, erledigt |
| Agent | freigegeben, nicht freigegeben |
| Watcher | aktiv, pausiert, gesperrt |
| Nachricht in der Inbox | Lokal, Ausstehend, Veröffentlicht |

Die Wörter für Chats folgen dem [Glossar](../../../../GLOSSARY.md). Eine Zahl am Reiter meint immer „so viele brauchen dich“.

Bei Arbeitsständen folgen auf den Titel die Nummer oder „lokal“, Fortschritt und Prüfstand. Die relative Zeit steht beim Titel, die letzte Aktivität darunter, etwa „Autopilot hat den Preisfilter ergänzt“.

Bei mehreren Pull Requests stehen Name und Anzahl im gemeinsamen Kopf. Die Zeilen beginnen mit Nummer und Titel. Die relative Zeit darf bei schmalen Geräten unter den Titel umbrechen. Der Stand steht als Wort vor dem Ereignis.

## Sprache

- **Du**, kurze Sätze, keine Technik, die man nicht braucht: „Der Rechner öffnet das Projekt …“
- **Knöpfe sagen, was geschieht:** „Draft-PR anlegen“, nicht „OK“. Eine Rückfrage wiederholt dieses Wort.
- **Ein Hindernis nennt Grund und Weg:** „Dieses Handy darf nicht antworten. Erlaube am Rechner Freigaben und Terminaleingaben.“
- **Unsicheres heißt unsicher:** „Unklar, ob es ankam“, nie eine Erfolgsmeldung ohne Beleg.
- **Verluste stehen vorher da, Gerettetes auch:** „Dein Text bleibt stehen.“
- Fachwörter wie Branch, Worktree und Draft-PR bleiben, wie Entwickler sie kennen. Beide Sprachen kommen später aus dem Katalog der App.
