# 281: Chats per Ziehen einem anderen Chat unterordnen

**What to build:** In der Übersicht zieht man einen Chat auf einen anderen; danach steht er als Kind unter ihm. Genauso hängt man ihn um oder löst ihn, auch wenn er durch Abzweigen entstand. Seine Kinder nimmt er immer mit.

**Type:** task

**Status:** ready-for-agent

Meldung: FB-089, FB-110 · Verwandt: 67 (Gesprächsbaum), 71 (Mindmap), 120 (eigene Gruppen), 203, 210, 224 (langes Drücken und Ziehen), 248

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer: „In der chat overview möchte ich sessions per drag-drop in eine parent-child beziehung bringen können.“

Später am selben Tag: „ich möchte in der session overview die sessions per drag-drop in ihrer hierachie umhängen können, sie nehmen ihre kinder dabei immer mit“

**Nutzen:** Zusammengehörige Arbeit steht zusammen, auch wenn die Chats unabhängig voneinander begonnen haben, etwa eine Projektleitung mit ihren Umsetzungen.

## Befund

- Ziehen gibt es schon: langes Drücken hebt eine Zeile an (`use-row-drag.ts`), Loslassen ändert die Reihenfolge. Es kennt nur Stellen zwischen den Zeilen einer Gruppe, kein Ziel **auf** einer Zeile. Gezogen werden ganze Bäume, einzelne Zweige nicht.
- Kinder zeigt die Übersicht schon, eingerückt unter ihrem Ursprung (`SessionGroup.vue`). Diese Beziehung entsteht heute nur durch Abzweigen oder Zusammenführen (`origins`).
- `origins` bedeutet mehr als Ordnung: Das Kind kennt das Gespräch des Ursprungs, sein Verlauf beginnt damit, und Archivieren nimmt den ganzen Baum mit (`archiveTree`). Eine von Hand gezogene Beziehung darf dort nicht einfach eingetragen werden.
- Die eigene Reihenfolge liegt am Rechner (`chat-order.json`) und ändert an den Sessions nichts. Das passt auch für diese Beziehung.

## Vorschlag

Die Beziehung ist reine Ordnung. Loslassen zwischen zwei Zeilen sortiert wie bisher; bleibt der Finger kurz auf der Mitte einer Zeile, hebt diese sich hervor, und Loslassen ordnet den Chat dort unter.

## Abnahmekriterien

- [ ] Ein Chat lässt sich durch langes Drücken auf einen anderen ziehen und steht danach eingerückt unter ihm. Alles, was unter ihm steht, geht über alle Ebenen mit und behält seine Ordnung; schon beim Ziehen ist das zu sehen.
  - Prüfung: standard · Komponententest, dazu am iPhone · Nutzer
- [ ] Vor dem Loslassen ist zu sehen, ob der Chat einsortiert oder untergeordnet wird und unter welchem. Bloßes Vorbeiziehen ordnet nichts unter.
  - Prüfung: standard · Komponententest, dazu am iPhone · Nutzer
- [ ] Sortieren, Rollen, Antippen und die Wischgesten gehen wie bisher (210, 224).
  - Prüfung: critical · vorhandene Tests, dazu am iPhone · Nutzer
- [ ] Jede Zeile lässt sich einzeln anheben, auch ein Kind tief im Baum und auch ein Zweig aus „Abzweigen“: unter einen anderen Chat, auf eine andere Ebene desselben Baums oder ganz heraus.
  - Prüfung: critical · Komponententest je Fall, dazu am iPhone · Nutzer
- [ ] Ein untergeordneter Chat lässt sich herausziehen und steht wieder für sich. Nach dem Unterordnen und Lösen lässt sich der Schritt direkt rückgängig machen.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Die Beziehung überträgt nichts: Kein Chat erfährt dadurch vom Gespräch, von Rechten oder vom Ordner des anderen, und kein Verlauf ändert sich.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Archivieren oder Beenden eines Chats archiviert oder beendet keine von Hand untergeordneten. Sie rücken eine Ebene nach oben.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Umhängen ändert nur, wo ein Zweig in der Übersicht steht. Woraus er entstand (`origins`), bleibt gespeichert und in „Mehr zum Chat“ zu sehen; „An den Ursprung zurück“ hängt ihn wieder dorthin. Von Hand Untergeordnetes ist davon zu unterscheiden, auch für Vorleser.
  - Prüfung: standard · Unit- und Komponententest
- [ ] Einen weggehängten Zweig archiviert der Baum seines Ursprungs nicht mehr mit; die Rückfrage beim Archivieren nennt genau die Chats, die es trifft.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Ein Chat kann nicht unter sich selbst oder einem seiner Kinder stehen; der Rechner lehnt das ab, auch wenn zwei Geräte gleichzeitig ziehen.
  - Prüfung: critical · Unit-Test am Rechner
- [ ] Die Beziehung gilt auf jedem gekoppelten Handy und übersteht Neuladen und Neustart. Ändern braucht dasselbe Recht wie die Reihenfolge; der Rechner prüft es.
  - Prüfung: critical · Unit-Test am Rechner und Komponententest
- [ ] Es geht auch ohne Ziehen, über das Menü der Zeile mit „Unterordnen“ und „Lösen“.
  - Prüfung: standard · Komponententest, dazu VoiceOver · manual
- [ ] Bei 320 px bleiben auch tief liegende Kinder lesbar.
  - Prüfung: standard · Test im Browser · manual
- [ ] Anheben und Loslassen ohne Bewegung ändert nichts, auch nicht beim letzten Kind einer Gruppe.
  - Prüfung: critical · Unit- und Komponententest

## Comments

- 27.12.2026, Feedback: Annahmen: Die Beziehung ordnet nur, das Kind bekommt keinen Kontext vom Elternchat. Sie gilt in der Übersicht am Handy; die Seitenleiste am Rechner und die Mindmap ändern sich nicht. Offen für die Projektleitung: ob Chats verschiedener Projekte sich unterordnen lassen. Vorschlag: nur innerhalb eines Projekts, weil die Übersicht nach Projekt gewählt wird (208).
- 27.12.2026, Feedback: Vorschlag: Zuerst eine kleine Probe der Geste am iPhone, weil Sortieren und Unterordnen sich eine Bewegung teilen.
- 27.12.2026, Projektleitung: Freigegeben, nach 272 und 276. Nur innerhalb eines Projekts. Zuerst ein kleiner Clickdummy der Geste mit Sortieren und Unterordnen in einer Liste; er steht in `umsetzung.md`, ich zeige ihn dem Nutzer. Gebaut wird erst nach seiner Antwort.
- 27.12.2026, Feedback: Nach der Freigabe um FB-110 erweitert: Umhängen gilt für jede Zeile, auch für Zweige aus „Abzweigen“, bisher waren sie ausgenommen. Kinder gehen immer mit. Annahmen: Die Herkunft bleibt gespeichert, nur der Platz ändert sich, und ein weggehängter Zweig wird nicht mehr mit seinem Ursprung archiviert. Die Probe sollte das Umhängen eines Zweigs mit Kindern mitzeigen. Damit ist auch die offene Frage zu FB-089 beantwortet: Es geht um die Ordnung.
- 27.12.2026, Projektleitung: Die Freigabe gilt auch für die Erweiterung, Platz in der Reihenfolge unverändert. Der Clickdummy zeigt zusätzlich: einen Zweig mit zwei Ebenen Kindern umhängen, herauslösen und „An den Ursprung zurück“. Unter sich selbst oder ein eigenes Kind lässt sich kein Chat ziehen; die Geste zeigt das schon beim Ziehen. Die Mindmap behält den Ursprung, wie angenommen.
- 27.12.2026, Projektleitung: **Geändert durch den Nutzer:** Die Mindmap folgt dem neuen Platz, Liste und Karte zeigen denselben Baum. Die frühere Annahme, sie behalte den Ursprung, gilt nicht mehr. Woraus der Chat entstand, bleibt unter „Mehr zum Chat“. Gebaut in zwei Teilen: zuerst über das Menü, dann per Ziehen.
- 27.12.2026, Feedback: Der Nutzer hat die Ziehgeste im Clickdummy des Backlog-Konzepts ausprobiert und bestätigt. 318 beschreibt sie genau: Die Karte behält ihren Inhalt, die Zeilen rutschen auseinander, Unterordnen braucht eine Pause von etwa einer halben Sekunde. Sie gilt auch hier und wird nur einmal gebaut. Zu klären durch die Projektleitung: ob es für die Chats noch eine eigene Probe braucht.
- 27.12.2026, Projektleitung: Die bestätigte Geste gilt auch hier, 318 beschreibt sie. **281 baut sie einmal, wiederverwendbar;** 318 nutzt sie. Keine eigene Grundsatzprobe mehr: Der Clickdummy zum Chatbaum übernimmt diese Geste, dort prüft der Nutzer nur noch, ob sie am iPhone auch bei Chats sauber läuft.
- 27.12.2026, Projektleitung: Kriterium zum Loslassen ohne Bewegung ergänzt (Befund von Ausbau: In der Vorlage löste sich dabei das letzte Kind heraus).
- 27.12.2026, Projektleitung: Umgekehrt: Das Backlog kommt zuerst, darum baut 318 die Geste, und dieses Ticket nutzt sie. Der Clickdummy zum Chatbaum ist weder angenommen noch abgelehnt; Etappe 1 pausiert auf Wunsch des Nutzers.
- 27.12.2026, Projektleitung: Vom Nutzer angenommen, nach dem Backlog-Konzept (K4, K5): Titel in einer Zeile, dritte Zeile nur bei Besonderem, Einzug nach den Maßen aus 317, Unterordnen wie in 318. In gefilterten Listen gibt es weder Baum noch Ziehen; ein Kind nennt dort klein seinen übergeordneten Chat.
