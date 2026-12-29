# 338: Neues Projekt vom Handy anlegen

**What to build:** Die Startseite hat unten ein Eingabefeld wie die anderen Seiten. Wer dort schreibt, was entstehen soll, bekommt ein neues Projekt und darin gleich den ersten Chat mit dieser Nachricht. „Idee“ im Kopf führt an dieselbe Stelle.

**Type:** task

**Status:** needs-triage

Meldung: FB-124, FB-154 · Verwandt: 336 (Knopf „Idee“ im Kopf), 351 (Eingabefeld dreizeilig), 208 (Startseite mit Projektwahl), 216 (Projekt öffnen), 297 (lange Vorgänge), sandbox-projekt/02 (Sandbox-Projekt anlegen)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 28.12.2026: „Auf der Projekt übersicht startet der idee button einen modal für ein neues projekt“

Der Nutzer am 29.12.2026: „Auf der Startseite fehlt mir ein composer um ein neues projekt zu starten“

**Nutzen:** Eine Idee, die zu keinem vorhandenen Projekt gehört, lässt sich unterwegs beginnen, ohne an den Rechner zu müssen.

## Befund

**Belegt** (nur gelesen):

- Das Handy kann bekannte Projekte auflisten und öffnen (`api/projects.ts`). Einen Auftrag zum Anlegen gibt es dort nicht.
- Am Rechner legt „Sandbox-Projekt“ schon einen eingerichteten Ordner mit Git und erstem Commit an und öffnet ihn (sandbox-projekt/02, `adapters/git-cli/sandbox.ts`). Die Einrichtung selbst liegt in `src/main/setup/`.

**Vermutet:** Diese Teile lassen sich für ein dauerhaftes Projekt mit eigenem Namen wiederverwenden.

## Entscheidung

Der Nutzer am 28.12.2026: Die erste Fassung legt nur ein neues, leeres Projekt an. Ein vorhandenes Repository von GitHub holen gehört nicht dazu und wäre ein eigenes Ticket.

Der Nutzer am 29.12.2026: Anlegen darf jedes Gerät, das schon Sessions starten darf.

## Abnahmekriterien

- [ ] Auf der Startseite steht das Eingabefeld an derselben Stelle und in derselben Form wie auf den anderen Hauptseiten. Der Platzhalter sagt, dass hier ein neues Projekt beginnt.
  - Prüfung: standard · Komponententest, Bilder · Nutzer
- [ ] Nach dem Schreiben schlägt Minimap einen Namen vor, den der Nutzer vor dem Anlegen ändern kann. Der Ort steht dabei. Ohne Bestätigung entsteht kein Projekt.
  - Prüfung: critical · Komponententest · Nutzer
- [ ] Nach dem Anlegen beginnt im neuen Projekt genau ein Chat mit der geschriebenen Nachricht und ihren Anhängen, und das Handy zeigt ihn. Scheitert das Anlegen oder der Start, bleibt der Text erhalten.
  - Prüfung: critical · Test am Hauptprozess, Komponententest mit Abbruch an jeder Stufe
- [ ] Ist schon ein Projekt gewählt, ist vor dem Senden klar zu erkennen, dass die Nachricht nicht dorthin geht.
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
- [ ] Jedes Gerät, das Sessions starten darf, darf auch Projekte anlegen; ein eigenes Recht gibt es nicht. Ohne dieses Recht ist das Eingabefeld erkennbar gesperrt und nennt den Grund.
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
