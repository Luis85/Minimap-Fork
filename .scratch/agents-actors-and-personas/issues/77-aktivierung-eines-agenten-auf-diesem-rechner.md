# 77: Aktivierung eines Agenten auf diesem Rechner

**What to build:** Ein Agent bleibt untätig, bis der Nutzer ihn im Fenster aktiviert; die Aktivierung trägt auch seine Stufe und gilt für genau den gedeckten Inhalt.

**Type:** task

**Blocked by:** 76, agenten-zugriff/44, agenten-zugriff/45

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 6 · Entscheidungen 43, 63, 87, 89, 102, 107, 154

**Anforderungen:** A16, A23, A28

Kein Clickdummy (E63). Mit Schritt 7 wird die Ablage eine Einstellung mit dem Merkmal „trägt Rechte“. Der Hash der Aktivierung läuft über `profile.md`, `tree.json` und die Liste der Werkzeugnamen (E154); jedes Werkzeug hat seine eigene Aktivierung (agentenwerkzeuge/06).

## Abnahmekriterien

- [ ] Beim Aktivieren sieht der Nutzer Profil, Baum, Werkzeugliste und die gewünschte Stufe; wirksam ist die Schnittmenge aus Wunsch und Freigabe.
  - Prüfung: critical · Komponententest und Test der Schnittmenge · manual
- [ ] Ändert sich das Gedeckte (auch nach `git pull`), ruht die Aktivierung, und der Agent hat `view`, bis der Nutzer neu aktiviert.
  - Prüfung: critical · Test mit geändertem Profil · manual
- [ ] Die Aktivierung liegt im Profil je Ordner, nie im Projekt, überdauert einen Neustart und ist widerrufbar. Ist die Datei unlesbar, gilt „nicht aktiviert“ (A28).
  - Prüfung: critical · Test mit beschädigter Datei · manual
- [ ] Aktivieren und Widerrufen sind Operationen mit dem Merkmal „nur der Mensch“ und stehen im Journal der Erteilungen.
  - Prüfung: critical · Test zusammen mit agenten-zugriff/44 und agenten-zugriff/45 · manual
- [ ] Einträge eines Agenten mit Profil in `agentApiAccess` entfallen einmalig, mit Sicherung der Datei (E102).
  - Prüfung: critical · Test mit einem Profil alter Form · manual
- [ ] Umgeschaltet wird die Zustellung an Projektagenten erst, wenn die Laufzeit alles übernimmt, was die Inbox heute aus dem Profil weitergibt (`prepareTurnInput`): Rolle, Anbieter, Modell, Aufwand, Schreibrecht und Post zwischen Agenten. Bis dahin startet sie die Inbox (E391).
  - Prüfung: critical · Test je Angabe: Profil hinein, Startangaben heraus, vorher und nachher gleich
- [ ] Beim Umstieg ruht jeder Projektagent, den der Nutzer bisher über die Inbox nutzte. Seine Post wartet und geht nicht verloren, die Oberfläche nennt ihn als „wartet auf Freigabe“, und nach der Freigabe kommt sie in ihrer Reihenfolge an. Alte Erlaubnisse der Inbox gelten nicht weiter (E392).
  - Prüfung: critical · Test mit einem Profil aus der Zeit davor: Post vor und nach der Freigabe, kein Lauf ohne Freigabe
- [ ] Eine geänderte Fassung gilt nach der Freigabe in jedem Chat des Agenten ab dem nächsten Lauf, nie im laufenden, und der Chat zeigt den Wechsel (E393).
  - Prüfung: critical · Test: Änderung während eines Laufs, danach nächster Lauf mit der neuen Fassung
- [ ] Texte nur aus dem Katalog `src/shared/i18n/`, Status als Wort, kein Hinweissatz.
  - Prüfung: review · Live-Prüfung in beiden Sprachen · manual

## Comments
