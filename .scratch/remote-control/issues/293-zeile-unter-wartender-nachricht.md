---
stage: verify
---

# 293: Unter einer wartenden Nachricht stehen Stand und Knöpfe in einer ruhigen Zeile

**What to build:** Unter einer Nachricht in der Warteschlange stehen ihr Stand, „Zurücknehmen“ und Kopieren zusammen in einer Zeile, gleich groß und in derselben Farbe wie die Knöpfe unter den Antworten.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-101 · Verwandt: 64 und 251 (wartende Nachrichten), 217 (Wechsel ohne Sprung), 234 (Kopierknopf unter der eigenen Nachricht), 245

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Was passiert

Der Nutzer, mit Bildschirmfoto vom iPhone: „wenn eine nachricht in der warteschlange ist sehen die option darunter komisch aus“.

Auf dem Bild stehen unter der gestrichelten Blase zwei Zeilen: zuerst allein rechts das Zeichen zum Kopieren, darunter klein und grau „Waiting“ und daneben groß und hell „Take back“. „Take back“ ist so groß wie der Text der Nachricht und fällt stärker auf als sie.

## Was passieren sollte

Eine Zeile direkt unter der Blase, an deren rechter Kante. Alles darin ist als Nebensache zu erkennen.

## Schritte zum Nachstellen

1. In einem Chat eine Nachricht senden, sodass der Agent arbeitet.
2. Währenddessen eine zweite senden.
3. Unter die gestrichelte Blase sehen.

## Ursache

**Belegt** (Code gelesen):

- Seit 234 bringt `ChatMessage.vue` den Kopierknopf unter jeder eigenen Nachricht selbst mit, in einer eigenen Zeile (`.under`). `WaitingMessages.vue` setzt Stand und „Zurücknehmen“ danach noch einmal darunter (`.state`). Beide kennen einander nicht.
- Beide Zeilen ziehen sich mit negativen Rändern zusammen (−20 px und −14 px). Diese Werte sind für je eine einzelne Zeile gedacht.
- „Zurücknehmen“ ist ein Knopf in normaler Schriftgröße und Textfarbe, der Stand daneben steht in `text-xs` und grau. Die Knöpfe unter Antworten sind grau mit Zeichen.

## Abnahmekriterien

- [ ] Stand, „Zurücknehmen“ und Kopieren stehen in einer Zeile unter der Blase, mittig zueinander. Das Zeichen zum Kopieren steht an derselben Stelle wie unter gesendeten Nachrichten.
  - Prüfung: standard · Test im Browser bei 390 und 320 px, der die Lage misst · Nutzer
- [ ] Schriftgröße und Farbe entsprechen den Knöpfen unter den Antworten; „Zurücknehmen“ hat wie sie ein Zeichen und ist weder größer noch heller als die Nachricht.
  - Prüfung: review · Bild vorher und nachher · Nutzer
- [x] Jeder Knopf misst mindestens 44 px, und die Flächen überlappen nicht, auch nicht mit der nächsten wartenden Nachricht.
  - Prüfung: critical · Test im Browser, der misst
- [x] Von „Wird gesendet“ über „Wartet“ bis zur abgeschickten Nachricht bewegen sich Blase und Kopieren nicht um mehr als 1 px; nur Stand und „Zurücknehmen“ kommen und gehen (217).
  - Prüfung: standard · Test im Browser
- [x] Das gilt mit einer und mehreren wartenden Nachrichten, mit Anhängen, bei angehaltener Warteschlange und auf Deutsch und Englisch.
  - Prüfung: standard · Test im Browser
- [x] „Zurücknehmen“ tut, was es heute tut: Der Text steht wieder im Eingabefeld, und die Nachricht geht nicht mehr ab.
  - Prüfung: critical · vorhandene Tests

## Comments

- 27.12.2026, Feedback: Vorschlag für die Folge von links: Stand, „Zurücknehmen“, Kopieren. Das Bildschirmfoto liegt nicht im Repository, weil es Chatinhalte zeigt.
- 27.12.2026, Projektleitung: Freigegeben, nach der Pause zusammen mit 287 und 284. Die Folge von links bleibt wie vorgeschlagen: Stand, „Zurücknehmen“, Kopieren.
- 27.12.2026, Umsetzung: Gebaut. Im Browser gemessen bei 390 und 320 px, Deutsch und Englisch: Blase und Kopieren bewegen sich von „Wird gesendet“ über „Wartet“ bis zur abgeschickten Nachricht um 0 px. Stand, „Zurücknehmen“ und Kopieren liegen mittig auf einer Höhe, vorher 22 px auseinander. Mit drei wartenden Nachrichten, Anhängen und angehaltener Warteschlange ist jeder Knopf mindestens 44 × 44 px, keine Fläche überlappt. Bilder: `../bilder/293-vorher-390.png`, `293-nachher-390.png`, `293-mehrere-320.png`.
- 27.12.2026, Umsetzung: Gepusht mit `9ae1fc5d24`, Lauf 52170182108 im zweiten Versuch grün, die App läuft darauf. Im ersten Versuch scheiterten zwei Fälle zu Workspaces, die einzeln wiederholt grün waren. Offen: der Blick des Nutzers auf Lage und Aussehen; gemessen ist die Lage.
