import glob,re,os,sys
C='546abeec3';CI='CI-Läufe 51900092161 und 51900121887 grün'
A='tests/unit/main/agent-api/';P='tests/unit/main/app/';S='tests/unit/shared/agent-api/';E='tests/e2e/eigenschaften/'
# Ticket: (Belegdateien, Bericht des Reviews, offene Kriterien mit Grund)
D={
'agenten-zugriff/31':(['docs/adr/0059-kern-ohne-fenster-mit-lokaler-tuer.md','GLOSSARY.md','docs/architecture.md'],'adr-kern-ohne-fenster.md',{}),
'agenten-zugriff/32':([P+'minimap-serve.test.ts',E+'kern-ohne-fenster.e2e.mjs'],'minimap-serve.md',{5:'das gebaute Paket unter Windows und macOS ist nicht geprüft',7:'gemessen ist nur Linux'}),
'agenten-zugriff/33':([P+'serve-core.busy.test.ts','tests/unit/main/quit/held.test.ts',E+'kern-ohne-fenster.e2e.mjs',E+'sessions-ohne-fenster.e2e.mjs'],'m2-kern-je-profil.md',{3:'verlangt die E2E je System, belegt ist nur Linux',7:'verlangt die E2E je System, belegt ist nur Linux',8:'verlangt die E2E je System, belegt ist nur Linux'}),
'agenten-zugriff/34':([S+'core-status.test.ts',P+'serve-core.status.test.ts',P+'face-parity.test.ts'],'core-status.md',{}),
'agenten-zugriff/35':([P+'serve-core.tokens.test.ts',A+'callers-client-tokens.test.ts',E+'tokens-ohne-fenster.e2e.mjs'],'m2-client-tokens.md',{1:'die Prüfung von Hand (Liste im Fenster) steht aus',4:'das Review der Rechte an Pipe und Socket je System steht aus'}),
'agenten-zugriff/36':(['scripts/lib/serve-verdict.mjs'],'linux-ohne-anzeige.md',{}),
'agenten-zugriff/38':([A+'operation-stream.test.ts',S+'define-operation.test.ts'],'stroeme.md',{}),
'agenten-zugriff/39':([A+'catalog/catalog-handlers.test.ts',P+'face-parity.test.ts'],'katalog-befragen.md',{}),
'agenten-zugriff/40':([S+'define-operation.test.ts'],'katalog-merkmale.md',{}),
'agenten-zugriff/41':([A+'mcp-server.test.ts',P+'fixed-tools.test.ts',P+'call-operation-parity.test.ts'],'mcp-auswahl.md',{}),
'agenten-zugriff/43':([A+'owner-refusals.test.ts',A+'gate-cost.test.ts',P+'window-operations.test.ts','tests/unit/main/ipc/routes/operation-streams.test.ts','tests/lint/besitzer-nur-aus-dem-fenster.test.ts'],'m2-fenster-am-tor.md',{}),
'agenten-zugriff/50':(['tests/lint/kein-gesicht-am-tor-vorbei.test.ts','tests/lint/kein-gesicht-am-tor-vorbei-abgrenzung.test.ts','docs/architecture.md'],'m2-regel-am-tor.md',{}),
'agenten-zugriff/68':(['tests/unit/main/quit/held-without-claude.test.ts',P+'serve-core.claude.test.ts',P+'not-checked-cause.test.ts',E+'sessions-ohne-fenster.e2e.mjs'],'m2-claude-fehlt.md',{3:'die Fälle mit zsh unter macOS liefen noch nicht'}),
'workflow-board/67':([P+'board-operations.test.ts','tests/unit/main/ipc/routes/workflow.board-operations.test.ts',S+'board-catalog.test.ts'],'m2-board-operationen.md',{}),
'erweiterungen/96':(['tests/e2e/jobs/16-minimap-einstellen/code-einer-erweiterung-beenden.e2e.mjs','tests/unit/main/windows/reload-pages.test.ts','tests/unit/main/ipc/routes/user-extensions.test.ts'],'m2-vertrauen-entziehen.md',{3:'M2-63: wirft ein Bündel beim Laden, fehlt der Hinweis; behoben mit erweiterungen/97',8:'M2-63, wie Kriterium 3',9:'M2-63: der Text verspricht den Hinweis auch nach einem Fehlschlag'}),
'agent-inbox/67':([P+'delivery-emergency.test.ts',P+'delivery-stop-kept.real-git.test.ts','tests/unit/main/ipc/routes/inbox-emergency.real-git.test.ts'],'m2-notstopp.md',{}),
'agent-driven-interactions/82':(['tests/unit/main/interaction-frame/quiz-answer-ids.test.ts','tests/unit/renderer/src/components/interactions/QuizIds.test.ts'],'m2-quiz-antworten.md',{3:'die gespeicherten Quizze im Test sind nachgebaut, nicht von `main` geschrieben'}),
'agent-driven-interactions/83':(['tests/unit/main/interaction-frame/grilling-answer-ids.test.ts','tests/unit/main/interaction-frame/form-answer-ids.test.ts','tests/unit/main/interaction-frame/custom-answer-ids.test.ts','tests/unit/main/interaction-frame/guest-field-names.test.ts'],'m2-lieferungen-26-12.md',{}),
'azure-devops/20':(['tests/unit/main/azure-devops/backlog-file.limits.test.ts','tests/unit/main/azure-devops/backlog-file.property.test.ts'],'m2-azure-lesen.md',{4:'die Tabelle aller Aufrufe von `parse` und `parseDocument` fehlt unter den Kommentaren'}),
'native-pull-requests/27':(['tests/unit/scripts/pr-record.test.ts'],'m2-akten.md',{}),
'native-pull-requests/28':(['tests/unit/scripts/pr-record-fassung-4.test.ts'],'m2-akten.md',{}),
'workflow-board/68':(['tests/e2e/eigenschaften/ticketfolge-ohne-fenster.e2e.mjs'],'m2-hypothesentest.md',{}),
}
KIND={'agenten-zugriff/31':'commit','agenten-zugriff/36':'befehl'}
dry='--dry' in sys.argv;tick=tot=0
for t,(files,rep,off) in D.items():
    for f in files:
        if not os.path.exists(f): print('FEHLT',t,f)
    c,ci=(C,CI) if t!='workflow-board/68' else ('8a920244b','CI-Lauf 51898209646 grün')
    a,n=t.split('/');p,=glob.glob(f'.scratch/{a}/issues/{n}-*.md');s=open(p).read()
    if 'Beleg:' in s and dry: print('hat schon Belege',t)
    h=s.index('## Abnahmekriterien');e=s.find('\n## ',h+5);e=len(s) if e<0 else e
    b=s[h:e].split('\n');out=[];k=0
    txt=', '.join(files)
    for i,l in enumerate(b):
        if l.startswith('- ['):
            k+=1;tot+=1;assert l.startswith('- [ ]'),(t,l[:80])
            if k not in off:l='- [x]'+l[5:];tick+=1
        out.append(l)
        if l.startswith('  - Prüfung') and k not in off:
            out.append(f'  - Beleg: {KIND.get(t,"test")} · {txt+"; " if txt else ""}je Kriterium beurteilt im Review `{rep}`; {ci} · {c}')
    rest=s[e:]
    if '\n## Comments' not in rest and '## Comments' not in rest: rest=rest.rstrip('\n')+'\n\n## Comments\n'
    o='Offen: '+'; '.join(f'Kriterium {i}, {g}' for i,g in off.items())+'.' if off else 'Alle Kriterien belegt.'
    line=f'- 2026-12-26, Haken nach „frei“ des Reviews (`{c}`, {ci}, nur Linux). {o}'
    # ans Ende des Abschnitts Comments
    ci0=rest.index('## Comments');nx=rest.find('\n## ',ci0+5)
    head,tail=(rest,'') if nx<0 else (rest[:nx],rest[nx:])
    last=head.rstrip().split('\n')[-1]
    head=head.rstrip('\n')+('\n' if last.startswith(('- ','  -')) else '\n\n')+line+'\n'
    s2=s[:h]+'\n'.join(out)+head+tail
    st='build' if off else 'verify'
    if s2.startswith('---\n'):
        fe=s2.index('\n---',3);fm=s2[:fe];fm=re.sub(r'\nstage: .*','\nstage: '+st,fm) if '\nstage:' in fm else fm+'\nstage: '+st;s2=fm+s2[fe:]
    else:s2=f'---\nstage: {st}\n---\n\n'+s2
    if not dry: open(p,'w').write(s2)
    print(t,k-len(off),'/',k,st)
print(tick,'von',tot)
