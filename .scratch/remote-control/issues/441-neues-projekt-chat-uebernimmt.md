# 441: Nach den Karten übernimmt ein Chat das neue Projekt

**What to build:** Sind die Grundlagen eines neuen Projekts über die Karten geklärt, geht es im selben Eingabefeld mit einem Chat weiter: Eine richtige Session öffnet sich im neuen Projekt und kennt alle Antworten. Das geht nur, wenn das Gerät Sessions starten darf.

**Type:** task

**Blocked by:** 338

**Status:** needs-triage

Meldung: FB-154 · Verwandt: 338 (Projekt über Karten anlegen), 351 (Eingabefeld dreizeilig), 297 (lange Vorgänge), setup-onboarding/01 (Einrichtung am Rechner)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 29.12.2026: „die idee ist, über den composer die grundlagen des projekts mit den interaktiven karten zu kobfigurieren, wenn man sessions erstellen darf übernimmt irgendwann ein chat und eine richtige session geht auf“

**Nutzen:** Von der Idee bis zum ersten Gespräch mit einem Agenten ist es ein Weg, ohne die Ansicht zu wechseln oder etwas doppelt zu erzählen.

## Befund

**Belegt** (nur gelesen): Am Rechner bietet „Projekt einrichten“ schon „Danach eine Einrichtungs-Session starten“ an. Claude fragt dort nach Ziel, Befehlen und Begriffen des Projekts und füllt damit die angelegten Dateien aus (Texte in `src/shared/i18n/de/setup.ts`).

**Vermutet:** Dieser Auftrag lässt sich für das Handy wiederverwenden und um die Antworten aus den Karten ergänzen.

## Entscheidung

Der Nutzer am 29.12.2026 (a): Der Chat übernimmt erst, wenn man auf „Im Chat weitermachen“ tippt, nicht von selbst.

## Abnahmekriterien

- [ ] Nach der letzten Karte bietet das Eingabefeld „Im Chat weitermachen“ an. Erst dieser Tipp startet eine Session.
  - Prüfung: critical · Komponententest, Test am Hauptprozess · Nutzer
- [ ] Es öffnet sich eine richtige Session im neuen Projekt. Sie steht in der Chat-Übersicht und am Rechner wie jede andere.
  - Prüfung: critical · Test am Hauptprozess · Nutzer
- [ ] Der Chat kennt alle Antworten aus den Karten und fragt sie nicht noch einmal ab.
  - Prüfung: review · Test des ersten Auftrags · Nutzer
- [ ] Anbieter und Einstellungen sind die eines jeden neuen Chats und vor dem Start sichtbar.
  - Prüfung: standard · Komponententest
- [ ] Fehlt dem Gerät das Recht, Sessions zu starten, ist das Projekt trotzdem fertig angelegt. Das Handy sagt, wo das Recht vergeben wird, und startet nichts; der Hauptprozess lehnt es ebenfalls ab.
  - Prüfung: critical · Vertragstest je Recht, Komponententest
- [ ] Ist kein Anbieter bereit oder scheitert der Start, bleiben Projekt und Antworten erhalten, und der Start lässt sich wiederholen. Ein doppelter Tipp startet keine zweite Session.
  - Prüfung: critical · Test am Hauptprozess, Komponententest

## Comments

- 29.12.2026, Feedback: Angelegt. Von 338 getrennt, damit das Anlegen ohne Session und KI für sich fertig werden kann. Offen beim Nutzer: Startet der Chat erst auf Tipp oder nach der letzten Karte von selbst? Annahme bis dahin: auf Tipp, weil ab da Tokens anfallen.
- 29.12.2026, Feedback: Entscheidung a eingetragen, die offene Frage ist damit beantwortet.
- 29.12.2026, Projektleitung: **Vom Nutzer entschieden („accepted“ auf die Empfehlung): kommt in 0.1.1,** nicht in #372 und nicht in 0.1.0.
- 29.12.2026, Projektleitung: **Jetzt für 0.1.2 vorgesehen.** Laut Produkt hat der Nutzer dort mit „ja“ entschieden, dass 0.1.1 klein bleibt und die Wünsche fürs Handy direkt danach kommen.
