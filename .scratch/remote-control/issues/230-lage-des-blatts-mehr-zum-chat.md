---
stage: verify
---

# 230: „Mehr zum Chat“ sitzt zu tief und das Kreuz klebt am rechten Rand

**What to build:** Das Blatt „Mehr zum Chat“ öffnet höher, hat links und rechts denselben Abstand, und das Kreuz steht ohne Rahmen an seinem Platz.

**Type:** bug

**Status:** ready-for-agent

Meldung: FB-033 · Verwandt: 221 („Mehr zum Chat“), 134 (Chat nach dem Zielbild, C8), 228 (Kopf weiter oben)

## Was passiert

Der Nutzer am 26.12.2026 zu einem Bildschirmfoto: „der more about chat modal ist nicht korrekt positioniert. zu tief zu rechts“. Auf Rückfrage, ob das Kreuz oder das ganze Fenster gemeint ist: „das fenster ist nach rechts verschoben“.

## Was passieren sollte

Das Blatt nutzt den Platz bis knapp unter die Uhr, sein Inhalt und das Kreuz schließen links und rechts mit demselben Abstand ab.

**Nutzen:** Alle Angaben und Knöpfe sind auf einen Blick da.

## Schritte zum Nachstellen

1. Am iPhone vom Homescreen einen Chat mit Kontingent öffnen und den Kontextknopf antippen.
2. Auf den Anfang des Blatts, das Kreuz rechts oben und den unteren Rand achten.

## Ursache

**Gemessen am Bildschirmfoto** (iPhone 14, umgerechnet auf 390 × 844 Punkte):

| Was | Punkte |
| --- | --- |
| Oberkante des Blatts vom oberen Bildschirmrand | etwa 143 |
| Abstand des Inhalts links und rechts | je etwa 17 |
| Abstand des Rahmens um das Kreuz vom rechten Rand | etwa 2 |

Auf diesem Bild reicht das Blatt genau von Rand zu Rand: Sein linker Rahmen liegt auf den ersten, sein rechter auf den letzten Bildpunkten. Eine Verschiebung zeigt das Bild also nicht, der Nutzer nimmt sie aber wahr. Der Rahmen um das Kreuz berührt seine Oberkante.

**Belegt** (nur gelesen, `BottomSheet.vue`):

- Das Blatt steht am unteren Rand und ist höchstens 88 % der Seite hoch. Mit dem Beginn der Seite unter der Statusleiste ergibt das genau die gemessenen 143 Punkte.
- Der Inhalt ist länger. Die Knöpfe „Umbenennen“, Wecken und Archivieren liegen auf dem Bild unterhalb des sichtbaren Teils.
- Der Kopf des Blatts hat rechts 6 px Abstand, links 16 px.
- Beim Öffnen legt `showModal()` den Fokus auf das erste bedienbare Element, das Kreuz. Darum hat es einen Rahmen, ohne dass jemand es berührt hat.

**Offen:** Woher der Eindruck kommt. Möglich sind: Das Blatt lässt sich am iPhone seitlich schieben oder steht beim Öffnen kurz versetzt, was ein Standbild nicht zeigt, oder das umrahmte Kreuz am rechten Rand zieht den Blick dorthin. Nichts davon ist belegt.

## Abnahmekriterien

- [ ] Das Blatt sitzt beim Öffnen, beim Rollen, bei seitlichem Ziehen und nach dem Schließen der Tastatur genau mittig und lässt sich seitlich nicht bewegen. Die Ursache des Eindrucks steht in den Comments.
  - Prüfung: critical · Test im Browser, der die Lage misst, dazu am iPhone · Nutzer

- [ ] Ist der Inhalt länger als der Platz, beginnt das Blatt knapp unter der Statusleiste. Kurzer Inhalt gibt ein niedriges Blatt am unteren Rand.
  - Prüfung: review · Bilder bei 390 und 320 px, dazu am iPhone · Nutzer
- [ ] Reicht der Platz nicht, ist angeschnitten zu erkennen, dass es weitergeht. Der letzte Knopf ist ganz erreichbar und liegt nicht unter dem Balken von iOS.
  - Prüfung: standard · Test im Browser · manual
- [x] Das Kreuz schließt rechts mit dem Inhalt ab. Sein Rahmen bleibt bei Bedienung mit der Tastatur ganz im Blatt, mit Abstand zu dessen Rändern.
  - Prüfung: standard · Test im Browser, der die Abstände misst
- [ ] Beim Öffnen mit dem Finger ist kein Rahmen zu sehen. Der Fokus steht auf dem Titel, und Vorleser beginnen dort.
  - Prüfung: standard · Komponententest, dazu am iPhone · manual
- [ ] Ein Tipp neben das Blatt schließt es weiter; dafür bleibt darüber genug Fläche, oder die Statusleiste zählt mit.
  - Prüfung: standard · Komponententest · manual
- [ ] Mit offener Tastatur, etwa beim Umbenennen, bleiben Feld und Knöpfe sichtbar.
  - Prüfung: standard · Komponententest · manual

## Comments

- 26.12.2026, Feedback: Annahme: „zu tief“ meint den Beginn des Blatts. „Zu rechts“ meint laut Nutzer das ganze Fenster, nicht nur das Kreuz.
- 26.12.2026, Projektleitung: Angenommen, nach 229, zusammen mit 219. Seitliches Schieben des Blatts ausschließen; ob der Eindruck damit weg ist, sagt der Nutzer am Gerät.
- 26.12.2026, Umsetzung: Gebaut, wartet auf die CI.
  - **Lage:** Langer Inhalt beginnt 44 px unter dem Anfang der Seite, vorher bei 12 % der Höhe; die 44 px bleiben zum Tippen daneben. Kurzer Inhalt gibt ein niedriges Blatt.
  - **Seitlich:** Im Browser ließ sich weder das alte noch das neue Blatt verschieben, bei 390, 320 und quer 844 px. Die Ursache des Eindrucks ist damit **nicht belegt**. Ausgeschlossen ist seitliches Schieben jetzt trotzdem, und links und rechts ist der Abstand überall gleich: Das Kreuz schloss 2 px anders ab als der Titel, die Felder darunter 4 px.
  - **Kreuz:** Der Fokus beginnt auf dem Titel, darum ist beim Öffnen kein Rahmen mehr zu sehen. Mit der Tastatur bedient hat der Rahmen 11 px Abstand zu den Rändern.
  - **Weiterrollen:** Angeschnittener Inhalt läuft unten aus; der letzte Knopf ist ganz erreichbar.
  - **Dabei gefunden und behoben:** Ein Tipp in ein Feld unter „Täglich wecken“ konnte das Blatt schließen, weil es im selben Moment über die Tastatur rückte.
  - **Nicht geprüft:** iPhone, dort auch der Balken von iOS.
- 27.12.2026, Umsetzung: `Entwurf grün` auf `b3b2c38cbc` (https://github.com/MichaelKayos/Minimap/actions/runs/52025156581). Offen: Lage, Fokus, Tippen daneben und Tastatur am iPhone.
