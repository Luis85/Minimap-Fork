# 377: Den Server in der App sehen und steuern

**What to build:** Eine Seite der Desktop-App zeigt, ob der Server läuft, wie es ihm geht und wer verbunden ist, und bietet Starten, Stoppen und Neustarten an.

**Type:** task

**Blocked by:** 376

**Status:** needs-triage

Meldung: FB-142 · Verwandt: 148 und 366 (Dienst), 361 (Leistung aufzeichnen), 378, systemmonitor

Plan: [Remote Control per CLI](../specs/cli-server.md)

## Anlass

„… den headless server für remote control starten können, monitoren, konfigurieren, steuern“ (29.12.2026)

**Nutzen:** Man sieht ohne Terminal und Protokolldatei, warum das Handy nicht verbindet oder ob ein Neustart gerade stört.

## Vorschlag

Die vorhandene Bedienung von Remote Control in der App (`RemoteControl.vue`, `RemoteDevices.vue`, `RemoteDiagnostics.vue`) wird dazu ausgebaut; keine zweite Stelle daneben.

## Abnahmekriterien

- [ ] Die Seite zeigt den Zustand (aus, startet, läuft, stoppt, gescheitert mit Grund), Laufzeit, Adresse und Version des gebauten Standes.
  - Prüfung: standard · Test je Zustand · standard
- [ ] Sie zeigt Speicher, Prozessorlast, arbeitende Chats und verbundene Geräte und aktualisiert sich, solange sie sichtbar ist.
  - Prüfung: review · Handy verbinden und trennen · Nutzer
- [ ] Die letzten Ereignisse des Servers stehen verständlich da: gestartet, beendet, abgestürzt, Verbindung abgelehnt. Prompts, Antworten, Kopplungscodes und Zugangsdaten kommen nicht vor.
  - Prüfung: critical · Test mit auffälligen Werten · standard
- [ ] Starten, Stoppen und Neustarten gehen von hier. Nach dem Neustart verbindet sich das Handy von selbst wieder.
  - Prüfung: critical · Neustart mit verbundenem Handy · Nutzer
- [ ] Endet der Server unerwartet, steht es in der App, mit Grund und Startknopf.
  - Prüfung: critical · Serverprozess beenden · manual
- [ ] Der Zustand ist auch außerhalb der Seite auf einen Blick zu erkennen.
  - Prüfung: review · Bild · Nutzer
- [ ] Texte in Deutsch und Englisch; bedienbar mit der Tastatur.
  - Prüfung: standard · vorhandene Regeln

## Comments

- 29.12.2026, Feedback: angelegt aus FB-142. Welche Werte gezeigt werden, ist ein Vorschlag; der Nutzer schrieb nur „monitoren“.
