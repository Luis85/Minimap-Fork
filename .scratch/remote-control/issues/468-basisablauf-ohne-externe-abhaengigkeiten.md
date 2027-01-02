# 468: Der Basisablauf geht in der installierten App ohne weitere Programme und ohne KI

**What to build:** Auf einem frischen Rechner mit nichts als der gebauten App lässt sich der ganze Weg von Hand gehen: Projekt anlegen, Idee, Feature mit Spezifikation, Tickets, Arbeit, Commit, Prüfung, lokal zusammenführen. Minimap legt die nötigen Dateien an und führt die Abläufe aus. Eine KI nimmt Schritte ab, ist aber nirgends Voraussetzung.

**Type:** task

**Blocked by:** 467

**Status:** needs-triage

Meldung: FB-168 · Verwandt: 467 (Git), 469 (lokaler Stand zuerst), 338 und 441 (neues Projekt), 455 (Workflows am Handy), workflows/34 (Vorlage „Projekt aufsetzen“), workflows/40 (menschliche Aufgaben), native-pull-requests/05 und 13 (lokal anlegen und mergen), setup-onboarding/01

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 30.12.2026: „Die App muss den Basis Workflow im gebauten Zustand ohne externe Abhängigkeiten abbilden können und die jeweils nötigen Dokumente und Artefakte anlegen und entsprechende Workflows ausführen können. Ohne angebundenes LLM muss der Workflow vollständig manuell bedienbar bleiben.“

**Nutzen:** Minimap ist vom ersten Start an brauchbar, auch ohne Konto, KI-Anbieter und Internet.

## Befund

**Belegt** (nur gelesen, 30.12.2026):

- Für den ersten Start ist schon entschieden, dass man die Agenten überspringen und mit Explorer, Editor, Git und Board arbeiten kann (`agent-providers/specs/bedienung.md`, Q45). Einen durchgehenden Ablauf bis zum Zusammenführen verlangt das nicht.
- Ideen, Features, Tickets und Pull Requests sind Markdown-Dateien im Projekt ([ADR 0036](../../../docs/adr/0036-ideen-und-pull-requests-in-markdown.md)) und brauchen weder GitHub noch KI.
- Pull Requests bleiben bis zur ausdrücklichen Veröffentlichung lokal (`native-pull-requests/spec.md`).
- Ohne installiertes Git ist die Projekteinrichtung heute gesperrt ([ADR 0024](../../../docs/adr/0024-git-voraussetzung.md)); das löst 467.

**Nicht geprüft:** an welchen Stellen der Weg heute abreißt. Das klärt das erste Kriterium.

## Annahmen

- Der Basisablauf ist die oben genannte Kette. Jeder Schritt der mitgelieferten Workflows hat eine Handlung, die ein Mensch ausführen und abschließen kann.
- „Ohne externe Abhängigkeiten“ heißt: kein Git, kein GitHub CLI, kein Node, kein KI-Programm, kein Internet.
- Gilt für die Desktop-App. Am Handy geht derselbe Ablauf, soweit das Gerät die Rechte hat.

## Abnahmekriterien

- [ ] Vor dem Bau: Eine Liste nennt je Schritt, was heute von Hand geht, was fehlt und welches Ticket es abdeckt. Lücken ohne Ticket werden eigene Tickets.
  - Prüfung: review · Bericht · Nutzer
- [ ] Die gebaute App geht auf einem System ohne Git, GitHub CLI, Node, KI-Programm und Internet den ganzen Weg vom leeren Ordner bis zum zusammengeführten Branch.
  - Prüfung: critical · E2E-Test am Paket, nicht am Entwicklungsstand · Nutzer
- [ ] Idee, Spezifikation, Ticket und Pull Request entstehen aus Vorlagen im Format des Projekts, auch ohne KI. Fehlt etwas, sagt das Formular, was.
  - Prüfung: standard · Integrationstest je Artefakt · manual
- [ ] Mitgelieferte Workflows laufen ohne KI bis zum Ende. Wo sonst ein Agent arbeitet, steht eine Aufgabe für den Menschen mit Anleitung, Eingabefeld und Abschluss.
  - Prüfung: critical · Engine-Test ohne Anbieter · manual
- [ ] Ohne KI führt kein Knopf ins Leere: Was eine KI braucht, ist als solches erkennbar, und die Alternative von Hand steht daneben.
  - Prüfung: review · Durchgang durch alle Ansichten, Desktop und Handy · Nutzer
- [ ] Wird später eine KI angebunden, macht sie in demselben Projekt und im laufenden Workflow weiter, ohne Umwandlung.
  - Prüfung: review · Integrationstest · manual

## Comments

- 30.12.2026, Feedback: Angelegt.
- 30.12.2026, Feedback: Reihenfolge der Projektleitung: nach 0.1.0, zuerst die Liste aus 469, dann die Probe zu 467, dann die Liste hier. Gebaut wird erst nach den ADRs.
