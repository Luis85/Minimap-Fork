# 390: Adresse und Port des Servers beim Start wählen

**What to build:** Wer den Server startet, kann Adresse und Port angeben. Scheitert das Binden, nennt der Befehl den wirklichen Grund.

**Type:** task

**Status:** needs-triage

Verwandt: 369 (eine Adresse für App und Server), 366

Prüfung: [12-Factor, Server ohne Fenster](../../../docs/twelve-factor.md#server-ohne-fenster), Faktor III und VII

## Befund

Gelesen auf `115c11bda4`, gemessen am 29.12.2026 am Rechner des Nutzers.

- Der Port steht fest im Code: 47831 (`PORT` in `src/main/adapters/remote-control/index.ts`), seit 369 für App und Server derselbe. Auf dem geprüften Stand hatte der Server noch 47832.
- Die Adresse wählt der Server selbst aus den privaten IPv4-Adressen des Rechners. Namen wie `docker` oder `virtual` kommen nach hinten, eine Angabe des Nutzers gibt es nicht (`addresses` in `src/main/adapters/remote-control/identity.ts`).
- „Port belegt“, „keine Netzadresse“ und „Selbstprüfung gescheitert“ enden alle mit demselben Grund `network` (`listen` in `src/main/adapters/remote-control/index.ts`).
- Der Server bindet einmal beim Start. Ein Weg, der nach einem Wechsel des Netzes neu bindet, fand sich nicht; ausprobiert ist es nicht.

## Abnahmekriterien

- [ ] `minimap serve --remote` nimmt Adresse und Port als Angaben des Befehls an; ohne sie bleibt alles wie heute, auch die gemeinsame Adresse von App und Server (369). Umgebungsvariablen sind dafür kein Weg (Q32).
  - Prüfung: standard · Unit-Test der Angaben, Start auf einem freien Port · manual
- [ ] Eine Adresse außerhalb der privaten Netze wird abgelehnt.
  - Prüfung: critical · Unit-Test je Netzbereich · manual
- [ ] Belegter Port, fehlende Adresse und gescheiterte Selbstprüfung haben je einen eigenen Grund mit Text in beiden Sprachen.
  - Prüfung: standard · Test je Grund · manual
- [ ] Wechselt die Adresse des Rechners im Betrieb, ist geklärt und beschrieben, was geschieht; der Server bleibt nicht still unerreichbar.
  - Prüfung: standard · Wechsel des WLANs mit verbundenem Handy · manual

## Comments
