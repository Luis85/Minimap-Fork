# Stand `pr-369/stand-m2`

## M2-TYPEN-1 (P1, owner improvement): Die Typprüfung der E2E-Hilfen ist rot

- **Regel:** Die Typprüfung ist auf jedem Stand grün.
- **Beleg:** `npx tsc --noEmit --incremental false -p tests/e2e/tsconfig.e2e.json` auf `6195ca05c4fba83fac7952452f6d8d416c92b923` und `364ea44b07ec18792d52aa43a4df4d2738529897`: `tests/e2e/run.mjs:157` (TS2704), `tests/e2e/support/main-inspector.mjs:19` (TS2488), `tests/e2e/support/serve-terminal.mjs:76` (TS2339). Auf `pr-369/leitstand` ohne 32 und 34 sauber.
- **Herkunft:** agenten-zugriff/32 und 34. Beide hatte ich freigegeben, ohne dass diese Typprüfung gelaufen war; die Freigaben waren insoweit falsch.
- **Folge:** hält den Prüfstandlauf und den Schnitt M2, nicht M1.
