# 38: Einträge anlegen, bearbeiten und löschen

**What to build:** Die Detailseite erzeugt aus dem Schema Formulare und Befehle zum Anlegen, Lesen, Bearbeiten und Löschen. Bestehende Fachobjekte verwenden ihre eigenen Schreibwege.

**Type:** task

**Plan:** [Entscheidungen D2, D6, D12](../spec.md#bedienung) · [Arbeitsvertrag und PR-Abgleich](../specs/autopilot.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 33, 37

**Status:** ready-for-agent

## Umsetzungsschnitt

**Lokal in #292.** Der [Index](../../../src/renderer/src/components/studio/model/ObjectIndex.vue) verwendet die vorhandenen Projektfassungen und den Versionsvergleich aus 04. Die Löschvorschau nennt eingehende Verweise. Bei offenen Verweisen, fehlenden Rechten oder einer geänderten Grundlage darf die Löschung nicht stattfinden. Die mitgelieferten Fachquellen bleiben lesend.

**Anschluss nach 33.** Nur die noch fehlenden Operationen des gemeinsamen Katalogs und die Aufrufe der jeweiligen Eigentümer ergänzen. Die lokale Eingabe wiederverwenden. Vor dem Abschluss die gleiche Prüfung über den Katalog und mit entzogenem Recht wiederholen.

Aus 36 die Formulare erzeugen und über den Katalog aus 33 mit den Schreibbefehlen des Eigentümers verbinden. Neue Objekte mit leerem Index starten. Speichern aktualisiert den Index, Abbruch erhält Eingaben nur im offenen Entwurf.

## Abnahmekriterien

- [ ] Eine Nutzerin legt eine Anfrage an, ändert die Frist und öffnet sie nach Neustart im Index. Abbruch lässt Werte, Auswahl und Zähler unverändert.
  - Prüfung: critical · Neuöffnen zeigt den geänderten Wert mit gleicher ID · studio
- [ ] Löschen zeigt betroffene Verweise und verlangt Bestätigung. Bei Konflikt bleibt die Eingabe erhalten. Nicht erlaubte Aktionen sind mit Grund gesperrt.
  - Prüfung: critical · Eine abgebrochene Löschung erhält Eintrag und Verweise · studio
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Journey für alle vier Aktionen über Studio und Katalog mit veraltetem Stand, Pflichtfeld und Löschabbruch · studio

## Comments

21.12.2026 · Lokaler Teil in 1de9bd6ba. ObjectEntryActions.test.ts und die Tests von Schema und Index prüfen unter anderem Löschabbruch, eingehende Verweise und veraltete Bearbeitungen. Die Bestätigung im Formular verändert den Entwurf. Die Übernahme ins Projekt verwendet weiterhin den Versionsvergleich des Produktmodells. Das Ticket bleibt wegen 33 offen.

21.12.2026 · Übergabe an den Autopilot. Eigentümerbefehle und Konfliktfälle festgelegt.
