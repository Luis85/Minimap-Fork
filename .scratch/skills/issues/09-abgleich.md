# 09: Abgleich zwischen Claude Code und anderen Agenten

**What to build:** Ein Skill in beiden Ordnern wird gemeinsam gespeichert; Abweichungen löst der Nutzer im Vergleich auf.

**Type:** task

**Blocked by:** 06, 08

**Status:** needs-triage

Plan: [Spezifikation](../spec.md) · D6, D7, D8, D9, D17

## Abnahmekriterien

- [ ] Waren die gemeinsamen Teile gleich, schreibt Speichern beide Fassungen; scheitert eine, nennt Minimap die geschriebene und die fehlende.
  - Prüfung: critical · zweiter Ordner nicht schreibbar · manual
- [ ] „Abweichend“ meint nur Name, Beschreibung, Anleitung und Begleitdateien, nicht Angaben für einen Agenten.
  - Prüfung: standard · nur `allowed-tools` verschieden · manual
- [ ] Der Vergleich zeigt beide Fassungen und bietet, eine zu übernehmen oder beide zusammenzuführen.
  - Prüfung: review · alle drei Wege · studio
- [ ] Für einen weiteren Agenten entsteht die zweite Fassung erst nach einer Vorschau.
  - Prüfung: standard · Agent hinzufügen, abbrechen · studio
- [ ] Änderungen eines Agenten gleicht Minimap nie von selbst ab.
  - Prüfung: critical · Datei von außen ändern, nichts wird geschrieben · manual
- [ ] Solange die Fassungen abweichen, ist der Skill im Editor nur lesbar; danach lässt er sich wieder bearbeiten.
  - Prüfung: standard · vor und nach dem Übernehmen, Abweichung entsteht bei offenem Entwurf · studio

## Comments
