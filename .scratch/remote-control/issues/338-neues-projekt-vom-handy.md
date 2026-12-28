# 338: Neues Projekt vom Handy anlegen

**What to build:** Auf der Startseite öffnet „Idee“ ein Blatt für ein neues Projekt. Name eingeben, anlegen, und das Projekt ist am Rechner eingerichtet, geöffnet und am Handy gewählt.

**Type:** task

**Blocked by:** 336

**Status:** needs-triage

Meldung: FB-124 · Verwandt: 208 (Startseite mit Projektwahl), 216 (Projekt öffnen), 297 (lange Vorgänge), sandbox-projekt/02 (Sandbox-Projekt anlegen)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 28.12.2026: „Auf der Projekt übersicht startet der idee button einen modal für ein neues projekt“

**Nutzen:** Eine Idee, die zu keinem vorhandenen Projekt gehört, lässt sich unterwegs beginnen, ohne an den Rechner zu müssen.

## Befund

**Belegt** (nur gelesen):

- Das Handy kann bekannte Projekte auflisten und öffnen (`api/projects.ts`). Einen Auftrag zum Anlegen gibt es dort nicht.
- Am Rechner legt „Sandbox-Projekt“ schon einen eingerichteten Ordner mit Git und erstem Commit an und öffnet ihn (sandbox-projekt/02, `adapters/git-cli/sandbox.ts`). Die Einrichtung selbst liegt in `src/main/setup/`.

**Vermutet:** Diese Teile lassen sich für ein dauerhaftes Projekt mit eigenem Namen wiederverwenden.

## Entscheidung

Der Nutzer am 28.12.2026: Die erste Fassung legt nur ein neues, leeres Projekt an. Ein vorhandenes Repository von GitHub holen gehört nicht dazu und wäre ein eigenes Ticket.

## Abnahmekriterien

- [ ] „Idee“ auf der Startseite öffnet ein Blatt mit dem Namen des Projekts und dem Ort, an dem es entsteht. Mehr ist nicht nötig, um anzulegen.
  - Prüfung: review · Komponententest, Bilder bei 320 und 390 Pixel · Nutzer
- [ ] Den übergeordneten Ordner legt der Nutzer einmal am Rechner fest. Das Handy schickt nur einen Namen, nie einen Pfad; der Rechner prüft ihn und legt nichts außerhalb dieses Ordners an.
  - Prüfung: critical · Test am Hauptprozess mit `..`, Trennzeichen, Links und reservierten Namen
- [ ] Ist noch kein Ordner festgelegt, sagt das Blatt, wo das am Rechner geht.
  - Prüfung: standard · Komponententest
- [ ] Gibt es den Namen schon, wird nichts überschrieben; das Blatt nennt den Grund, und die Eingabe bleibt stehen.
  - Prüfung: critical · Test am Hauptprozess, Komponententest
- [ ] Das neue Projekt ist wie über „Projekt einrichten“ eingerichtet, hat Git mit einem ersten Commit und ist danach geöffnet und am Handy gewählt. Nichts wird veröffentlicht.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Nur Geräte mit dem passenden Recht dürfen anlegen; welches das ist, legt der Entwurf vor dem Bau fest. Ohne das Recht ist der Knopf erkennbar gesperrt.
  - Prüfung: critical · Vertragstest je Recht
- [ ] Doppelter Tipp oder abgerissene Verbindung legen kein zweites Projekt an. Scheitert ein Schritt, bleibt kein halbes Projekt in der Liste.
  - Prüfung: critical · Test am Hauptprozess
- [ ] Der Fortschritt ist sichtbar; gibt es 297 schon, als Vorgang dort.
  - Prüfung: standard · Komponententest

## Comments

- 28.12.2026, Feedback: Annahme: Nach dem Anlegen landet man auf der Seite „Chats“ des neuen Projekts, wie beim Öffnen eines vorhandenen.
- 28.12.2026, Projektleitung: Angenommen als Wunsch. Vor dem Bau kommt ein Entwurf zu Recht und Ordner, den der Nutzer bestätigt; ein neues Recht für Geräte entscheidet nur er. Erste Fassung nur leer, bis er anders antwortet.
- 28.12.2026, Projektleitung: Umfang entschieden (nur leer). Offen bleibt der Entwurf zu Recht und Ordner vor dem Bau.
