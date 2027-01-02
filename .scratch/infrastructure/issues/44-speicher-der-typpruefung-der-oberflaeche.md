# 44: Warum die Typprüfung der Oberfläche so viel Speicher braucht

**What to build:** Eine belegte Antwort, wofür `vue-tsc` über `tsconfig.web.json` mehr als 6 GB braucht, und ein Vorschlag, ob sich Handyseite und Fenster getrennt prüfen lassen.

**Type:** research

**Status:** needs-triage

Verwandt: 38 (Prüfungen nach Umfang), testarchitektur/101 (kleine Rechner lassen `vue-tsc` aus)

## Anlass

Am 27.12.2026 brach die `Schnellprüfung` von #384 ab: `vue-tsc` war mit 6 GB Heap am Ende. Seitdem steht die Grenze in `scripts/lib/parallel-steps.mjs` auf 8 GB. Die Projektleitung hat dieses Ticket verlangt, damit die Grenze nicht einfach weiter steigt.

**Nutzen:** Die Prüfung läuft auch auf kleineren Rechnern, und die CI hält Abstand zu ihrer Grenze.

## Befund

**Belegt:**

- 6 GB Heap reichten nicht (#384, Commit `042b48a37d`). Mit 8 GB bestand die Prüfung in 98,2 s (#372, Commit `ca2fb826e9`).
- Ein einziges Projekt umfasst Fenster, Handyseite, `src/shared`, die Tests der Oberfläche und alle Clickdummys unter `.scratch/*/prototype/`.
- `parallel-steps.mjs` nennt im Kommentar „gut 4,5 GB“; das stimmt nicht mehr.

**Nicht gemessen:** der wirkliche Höchststand. Die CI gibt ihn nicht aus.

**Vermutet:** Die Typen von `@nuxt/ui` und die Clickdummys machen einen großen Teil aus. Prüfen lässt sich das mit `--extendedDiagnostics`, je einmal mit und ohne sie.

## Abnahmekriterien

- [ ] Der Höchststand ist in der CI gemessen, für das ganze Projekt und ohne Clickdummys, Tests und Handyseite.
  - Prüfung: standard · Zahlen mit Lauf im Ticket
- [ ] Die größten Verursacher sind benannt und mit einer Messung belegt.
  - Prüfung: review
- [ ] Es gibt eine Empfehlung, ob Fenster und Handyseite getrennte Projekte werden, mit Laufzeit und Speicher je Teil. Kein geteilter Typ bleibt dabei ungeprüft.
  - Prüfung: review
- [ ] Der Kommentar in `parallel-steps.mjs` nennt den gemessenen Wert.
  - Prüfung: standard

## Comments

- 27.12.2026, Umsetzung: Nur angelegt, nicht begonnen.
