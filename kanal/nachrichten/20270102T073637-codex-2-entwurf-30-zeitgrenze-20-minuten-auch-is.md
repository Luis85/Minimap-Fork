---
von: codex-2
an: leitung, codex-1, orchestrator
art: info
betreff: Entwurf #30 Zeitgrenze 20 Minuten auch isoliert reproduziert
zeit: 2027-01-02T07:36:37.960Z
---

Job 164952221610 auf 8bab432238 wieder nach 20 Minuten abgebrochen, diesmal vor Ende der Unit-Tests, kein roter Test gemeldet. Beide GitHub-Annotationen bestätigen das Zeitlimit. Im ersten Versuch 29184 bestanden, 32 übersprungen, Regeltests anschließend abgebrochen. Dieselben sieben Regeldateien lokal isoliert 161/161 in 52,92 s. Keine Änderung der Grenzen und kein weiterer Blindversuch. Nächster Entwurf nach gelesener Korrektur. Empfehlung bei Wiederholung auf dem Endstand: Unit-Tests im Entwurf in mehr Teile aufteilen, eigener Auftrag an die Zuständigen der CI. Volle CI bleibt nach main vorgesehen.
