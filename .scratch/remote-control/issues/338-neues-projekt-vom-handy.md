# 338: Neues Projekt vom Handy anlegen

**What to build:** Die Startseite hat unten ein Eingabefeld wie die anderen Seiten. Wer dort ein neues Projekt beginnt, klärt die Grundlagen über interaktive Karten und bekommt ein neues, leeres, eingerichtetes Projekt, ganz ohne Session und ohne KI. „Idee“ im Kopf führt an dieselbe Stelle.

**Type:** task

**Status:** needs-triage

Meldung: FB-124, FB-154 · Verwandt: 441 (danach übernimmt ein Chat), 336 (Knopf „Idee“ im Kopf), 351 (Eingabefeld dreizeilig), 208 (Startseite mit Projektwahl), 216 (Projekt öffnen), 297 (lange Vorgänge), sandbox-projekt/02 (Sandbox-Projekt anlegen)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 28.12.2026: „Auf der Projekt übersicht startet der idee button einen modal für ein neues projekt“

Der Nutzer am 29.12.2026: „Auf der Startseite fehlt mir ein composer um ein neues projekt zu starten“

**Nutzen:** Eine Idee, die zu keinem vorhandenen Projekt gehört, lässt sich unterwegs beginnen, ohne an den Rechner zu müssen.

## Befund

**Belegt** (nur gelesen):

- Das Handy kann bekannte Projekte auflisten und öffnen (`api/projects.ts`). Einen Auftrag zum Anlegen gibt es dort nicht.
- Am Rechner legt „Sandbox-Projekt“ schon einen eingerichteten Ordner mit Git und erstem Commit an und öffnet ihn (sandbox-projekt/02, `adapters/git-cli/sandbox.ts`). Die Einrichtung selbst liegt in `src/main/setup/`.
- „Projekt einrichten“ am Rechner klärt die Grundlagen schon ohne KI: Ticket-Ordner, Sprache der Dateien, Skill `minimap-tickets` (`src/shared/i18n/de/setup.ts`).
- Karten für Rückfragen gibt es am Handy im Chatverlauf (`components/chat/AskCard.vue`, `RequestCard.vue`).

**Vermutet:** Diese Teile lassen sich für ein dauerhaftes Projekt mit eigenem Namen wiederverwenden.

## Entscheidung

Der Nutzer am 28.12.2026: Die erste Fassung legt nur ein neues, leeres Projekt an. Ein vorhandenes Repository von GitHub holen gehört nicht dazu und wäre ein eigenes Ticket.

Der Nutzer am 29.12.2026: „projekte anlegen sollte doch besser ein eigenes recht sein“. Das ersetzt seine Antwort kurz davor, das Recht zum Starten von Sessions genüge.

Der Nutzer am 29.12.2026: „um ein projekt anzulegen braucht man keine sessions. Der erste Schritt soll ohne sessions und ki passieren können.“

Der Nutzer am 29.12.2026: „die idee ist, über den composer die grundlagen des projekts mit den interaktiven karten zu kobfigurieren, wenn man sessions erstellen darf übernimmt irgendwann ein chat und eine richtige session geht auf“. Die Karten gehören hierher, der Chat danach zu 441.

## Abnahmekriterien

- [ ] Auf der Startseite steht das Eingabefeld an derselben Stelle und in derselben Form wie auf den anderen Hauptseiten. Der Platzhalter sagt, dass hier ein neues Projekt beginnt.
  - Prüfung: standard · Komponententest, Bilder · Nutzer
- [ ] Nach der ersten Eingabe führen Karten nacheinander durch die Grundlagen: Name, Ziel in einem Satz, Sprache der Dateien, Skill für Tickets. Die Karten sind fest vorgegeben und kommen ohne KI aus. Sie sehen aus und bedienen sich wie die Karten im Chat.
  - Prüfung: review · Komponententest, Bilder bei 320 und 390 Pixel · Nutzer
- [ ] Nur der Name ist Pflicht. Alles andere hat eine Vorgabe oder lässt sich überspringen, und jede Antwort lässt sich vor dem Anlegen noch ändern.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Die Antworten landen in der Einrichtung des Projekts, das Ziel steht danach lesbar im Projekt.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Die letzte Karte zeigt alle Antworten, den Ordnernamen und seinen Ort; den Ordnernamen bildet Minimap nach festen Regeln. Erst „Anlegen“ auf dieser Karte legt etwas an. Wer vorher abbricht, hinterlässt nichts am Rechner.
  - Prüfung: critical · Komponententest · Nutzer
- [ ] Anlegen startet keine Session, ruft keinen Anbieter auf und kostet keine Tokens. Es geht auch, wenn kein Anbieter eingerichtet, angemeldet oder erreichbar ist.
  - Prüfung: critical · Test am Hauptprozess ohne jeden Anbieter
- [ ] Danach ist das neue Projekt gewählt und leer. Das Weitermachen im Chat gehört zu 441. Scheitert das Anlegen, bleiben alle Antworten erhalten.
  - Prüfung: critical · Test am Hauptprozess, Komponententest mit Abbruch an jeder Stufe
- [ ] Das Feld sagt eindeutig, dass hier ein Projekt entsteht und keine Nachricht an einen Agenten geht, auch wenn schon ein Projekt gewählt ist. Angelegt wird mit „Anlegen“, nicht mit „Senden“.
  - Prüfung: critical · Komponententest · Nutzer
- [ ] „Idee“ auf der Startseite führt in dieses Eingabefeld. Es gibt keinen zweiten Weg zum Anlegen.
  - Prüfung: review · Komponententest, Bilder bei 320 und 390 Pixel · Nutzer
- [ ] Den übergeordneten Ordner legt der Nutzer einmal am Rechner fest. Das Handy schickt nur einen Namen, nie einen Pfad; der Rechner prüft ihn und legt nichts außerhalb dieses Ordners an.
  - Prüfung: critical · Test am Hauptprozess mit `..`, Trennzeichen, Links und reservierten Namen
- [ ] Ist noch kein Ordner festgelegt, sagt das Blatt, wo das am Rechner geht.
  - Prüfung: standard · Komponententest
- [ ] Gibt es den Namen schon, wird nichts überschrieben; das Blatt nennt den Grund, und die Eingabe bleibt stehen.
  - Prüfung: critical · Test am Hauptprozess, Komponententest
- [ ] Das neue Projekt ist wie über „Projekt einrichten“ eingerichtet, hat Git mit einem ersten Commit und ist danach geöffnet und am Handy gewählt. Nichts wird veröffentlicht.
  - Prüfung: critical · Test am Hauptprozess
- [ ] „Projekte anlegen“ ist ein eigenes Recht je Gerät, anfangs aus, auch für schon gekoppelte Geräte. Vergeben kann es nur der Mensch am Rechner, in der App und am Terminal des Servers; entziehen lässt es sich jederzeit und wirkt sofort. Ohne dieses Recht ist das Eingabefeld erkennbar gesperrt und sagt, wo es vergeben wird. Das Recht, Sessions zu starten, ist zum Anlegen nicht nötig.
  - Prüfung: critical · Vertragstest je Recht
- [ ] Doppelter Tipp oder abgerissene Verbindung legen kein zweites Projekt an. Scheitert ein Schritt, bleibt kein halbes Projekt in der Liste.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Der Fortschritt ist sichtbar; gibt es 297 schon, als Vorgang dort.
  - Prüfung: standard · Komponententest

## Comments

- 28.12.2026, Feedback: Annahme: Nach dem Anlegen landet man auf der Seite „Chats“ des neuen Projekts, wie beim Öffnen eines vorhandenen.
- 28.12.2026, Projektleitung: Angenommen als Wunsch. Vor dem Bau kommt ein Entwurf zu Recht und Ordner, den der Nutzer bestätigt; ein neues Recht für Geräte entscheidet nur er. Erste Fassung nur leer, bis er anders antwortet.
- 28.12.2026, Projektleitung: Umfang entschieden (nur leer). Offen bleibt der Entwurf zu Recht und Ordner vor dem Bau.
- 29.12.2026, Feedback: Um das Eingabefeld ergänzt (FB-154). Das Blatt aus der ersten Fassung entfällt als eigener Weg; Name und Ort stehen in der Bestätigung. Annahmen: Der erste Chat beginnt sofort nach dem Anlegen, mit Anbieter und Einstellungen wie bei jedem neuen Chat. Nicht mehr durch 336 blockiert, weil das Eingabefeld den Knopf im Kopf nicht braucht.
- 29.12.2026, Feedback: Recht vom Nutzer entschieden (a). Offen bleibt nur, wo der Ordner am Rechner festgelegt wird.
- 29.12.2026, Feedback: Der Nutzer hat das Recht neu entschieden: ein eigenes. Annahme: Für den ersten Chat im neuen Projekt braucht das Gerät zusätzlich das Recht, Sessions zu starten; fehlt es, entsteht nur das Projekt, und das Handy sagt es vorher.
- 29.12.2026, Feedback: Nach dem Einwand des Nutzers neu geschnitten: Anlegen und erster Chat sind zwei Schritte, der erste läuft ohne Session und KI. Die beiden Annahmen von heute, dass der erste Chat sofort beginnt und das Startrecht dafür nötig ist, gelten nicht mehr. Annahme: Im Eingabefeld steht der Name des Projekts, keine Beschreibung.
- 29.12.2026, Feedback: Auf Wunsch des Nutzers um die Karten ergänzt. Die Annahme, dass im Feld nur der Name steht, gilt nicht mehr. Annahme: Die Karten fragen Name, Ziel, Sprache der Dateien und Skill für Tickets ab; der Ticket-Ordner behält seine Vorgabe.
- 29.12.2026, Projektleitung: **Vom Nutzer entschieden („accepted“ auf die Empfehlung): kommt in 0.1.1,** nicht in #372 und nicht in 0.1.0.
- 29.12.2026, Projektleitung: **Jetzt für 0.1.2 vorgesehen.** Laut Produkt hat der Nutzer dort mit „ja“ entschieden, dass 0.1.1 klein bleibt und die Wünsche fürs Handy direkt danach kommen.
- 30.12.2026, Feedback: Der Nutzer möchte im selben Eingabefeld später auch mit einem Gesamtleiter über alle Projekte sprechen (463). Das Anlegen bleibt ohne Session und KI. Bitte das Feld so bauen, dass ein zweites Ziel dazukommen kann, und beides im selben Clickdummy zeigen.
