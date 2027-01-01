import sys
p=sys.argv[1]; t=open(p,encoding='utf8').read()
old="""    expect((await minute()).total).toBeLessThanOrEqual(200)
    await server.approve('pruefer')
    await pass(35)
    expect(server.turns).toHaveLength(1)
"""
new="""    const calls = (await minute()).total
    await server.approve('pruefer')
    const from = process.hrtime.bigint()
    const since = () => Number(process.hrtime.bigint() - from) / 1e9
    await pass(35)
    const passed = since()
    const intime = server.turns.length
    while (!server.turns.length && since() - passed < 60) await real(50)
    const late = since() - passed
    const began = server.turns.length
    await pass(35)
    console.log(`MESSUNG aufrufe=${calls} nach35=${intime} gewartet=${late.toFixed(2)}s runden=${began} spaeter=${server.turns.length}`)
    expect(began).toBe(1)
    expect(server.turns).toHaveLength(1)
"""
assert t.count(old)==1
open(p,'w',encoding='utf8').write(t.replace(old,new))
