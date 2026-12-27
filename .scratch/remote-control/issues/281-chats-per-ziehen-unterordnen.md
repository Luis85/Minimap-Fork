# 281: Chats per Ziehen einem anderen Chat unterordnen

**What to build:** In der Übersicht zieht man einen Chat auf einen anderen; danach steht er als Kind unter ihm. Genauso löst man ihn wieder.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-089 · Verwandt: 67 (Gesprächsbaum), 71 (Mindmap), 120 (eigene Gruppen), 203, 210, 224 (langes Drücken und Ziehen), 248

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer: „In der chat overview möchte ich sessions per drag-drop in eine parent-child beziehung bringen können.“

**Nutzen:** Zusammengehörige Arbeit steht zusammen, auch wenn die Chats unabhängig voneinander begonnen haben, etwa eine Projektleitung mit ihren Umsetzungen.

## Befund

- Ziehen gibt es schon: langes Drücken hebt eine Zeile an (`use-row-drag.ts`), Loslassen ändert die Reihenfolge. Es kennt nur Stellen zwischen den Zeilen einer Gruppe, kein Ziel **auf** einer Zeile. Gezogen werden ganze Bäume, einzelne Zweige nicht.
- Kinder zeigt die Übersicht schon, eingerückt unter ihrem Ursprung (`SessionGroup.vue`). Diese Beziehung entsteht heute nur durch Abzweigen oder Zusammenführen (`origins`).
- `origins` bedeutet mehr als Ordnung: Das Kind kennt das Gespräch des Ursprungs, sein Verlauf beginnt damit, und Archivieren nimmt den ganzen Baum mit (`archiveTree`). Eine von Hand gezogene Beziehung darf dort nicht einfach eingetragen werden.
- Die eigene Reihenfolge liegt am Rechner (`chat-order.json`) und ändert an den Sessions nichts. Das passt auch für diese Beziehung.

## Vorschlag

Die Beziehung ist reine Ordnung. Loslassen zwischen zwei Zeilen sortiert wie bisher; bleibt der Finger kurz auf der Mitte einer Zeile, hebt diese sich hervor, und Loslassen ordnet den Chat dort unter.

## Abnahmekriterien

- [ ] Ein Chat lässt sich durch langes Drücken auf einen anderen ziehen und steht danach eingerückt unter ihm. Seine eigenen Kinder und Zweige gehen mit.
  - Prüfung: standard · Komponententest, dazu am iPhone · Nutzer
- [ ] Vor dem Loslassen ist zu sehen, ob der Chat einsortiert oder untergeordnet wird und unter welchem. Bloßes Vorbeiziehen ordnet nichts unter.
  - Prüfung: standard · Komponententest, dazu am iPhone · Nutzer
- [ ] Sortieren, Rollen, Antippen und die Wischgesten gehen wie bisher (210, 224).
  - Prüfung: critical · vorhandene Tests, dazu am iPhone · Nutzer
- [ ] Ein von Hand untergeordneter Chat lässt sich herausziehen und steht wieder für sich. Nach dem Unterordnen und Lösen lässt sich der Schritt direkt rückgängig machen.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Die Beziehung überträgt nichts: Kein Chat erfährt dadurch vom Gespräch, von Rechten oder vom Ordner des anderen, und kein Verlauf ändert sich.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Archivieren oder Beenden eines Chats archiviert oder beendet keine von Hand untergeordneten. Sie rücken eine Ebene nach oben.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Zweige aus „Abzweigen“ behalten ihren Ursprung. Von Hand Untergeordnetes ist davon zu unterscheiden, auch für Vorleser.
  - Prüfung: standard · Unit- und Komponententest
- [ ] Ein Chat kann nicht unter sich selbst oder einem seiner Kinder stehen; der Rechner lehnt das ab, auch wenn zwei Geräte gleichzeitig ziehen.
  - Prüfung: critical · Unit-Test am Rechner
- [ ] Die Beziehung gilt auf jedem gekoppelten Handy und übersteht Neuladen und Neustart. Ändern braucht dasselbe Recht wie die Reihenfolge; der Rechner prüft es.
  - Prüfung: critical · Unit-Test am Rechner und Komponententest
- [ ] Es geht auch ohne Ziehen, über das Menü der Zeile mit „Unterordnen“ und „Lösen“.
  - Prüfung: standard · Komponententest, dazu VoiceOver · manual
- [ ] Bei 320 px bleiben auch tief liegende Kinder lesbar.
  - Prüfung: standard · Test im Browser · manual

## Comments

- 27.12.2026, Feedback: Annahmen: Die Beziehung ordnet nur, das Kind bekommt keinen Kontext vom Elternchat. Sie gilt in der Übersicht am Handy; die Seitenleiste am Rechner und die Mindmap ändern sich nicht. Offen für die Projektleitung: ob Chats verschiedener Projekte sich unterordnen lassen. Vorschlag: nur innerhalb eines Projekts, weil die Übersicht nach Projekt gewählt wird (208).
- 27.12.2026, Feedback: Vorschlag: Zuerst eine kleine Probe der Geste am iPhone, weil Sortieren und Unterordnen sich eine Bewegung teilen.
- 27.12.2026, Projektleitung: Freigegeben, nach 272 und 276. Nur innerhalb eines Projekts. Zuerst ein kleiner Clickdummy der Geste mit Sortieren und Unterordnen in einer Liste; er steht in `umsetzung.md`, ich zeige ihn dem Nutzer. Gebaut wird erst nach seiner Antwort.
