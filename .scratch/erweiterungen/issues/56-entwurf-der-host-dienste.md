# 56: Entwurf der Host-Dienste

**What to build:** Der Nutzer entscheidet über den Entwurf der Host-Dienste: den kleinen, typisierten Satz technischer Dienste, den ein Plugin in seinen Daten anfordert und der Host gewährt, für Kern- und Nutzer-Plugins gleich.

**Type:** grilling

**Status:** ready-for-human

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 107, 209, 218

**Anforderungen:** A10

ADR `0021-eine-plugin-api-fuer-kern-und-nutzer`. Bestehend: erweiterungen/38 (blockiert von 31), 35, 48 bis 51, kern-und-ports/02 bis 09.

## Abnahmekriterien

- [ ] Der Plan nennt jeden Host-Dienst mit Schnittstelle (aus `files`, `appFiles`, `watcher`, `log`, `platform`, `system`, `pty`, `settings`, `scopes`, `registry`, `ports.*`), wie ein Manifest ihn anfordert und wer ihn gewährt.
  - Prüfung: review · Abschnitt „Plugin-Modell“ im Plan mit Entscheidungsnummern · manual
- [ ] Der Plan nennt, wie ein Manifest Rechte auf Operationen des Katalogs nennt (Art `plugin`), was aus den Einzweck-Plätzen (`studioFrame`, `openQuestion`, `askAutopilotQuestion`) wird und wie die Interzeptoren der Workflows ein Dienst des Hosts werden.
  - Prüfung: review · Abschnitt im Plan · manual
- [ ] Je Eintrag der Erlaubnisliste (`tests/lint/core-glieder-erlaubt.ts`, 122 Einträge auf diesem Branch, 123 nach Pull Request #351; vor dem Bau neu gezählt gegen `main`, E209) steht das Ziel: Operation, Host-Dienst oder bleibt mit Entscheidung des Nutzers.
  - Prüfung: review · Tabelle im Plan · manual
- [ ] Der Entwurf ist mit `review-plan loesung` unabhängig geprüft; die Folgetickets sind danach berichtigt und tragen einen Status ohne offene Frage.
  - Prüfung: review · Bericht unter `.scratch/architecture/research/`; Status der Folgetickets · manual

## Comments
