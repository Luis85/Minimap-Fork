/**
 * Ob `claude` sicher fehlt, mit der echten Login-Shell (agenten-zugriff/68): bash unter Linux, zsh unter macOS. Eine
 * Datei ohne Ausführungsrecht, ein Link ohne Ziel und ein Ordner, den der Nutzer nicht einsehen darf, sind kein Fehlen;
 * der Aufruf scheitert dort als „nicht gestartet“.
 */
import { chmodSync, existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { claudeCli } from '@src/main/adapters/claude-cli'
import { createMacPlatform } from '@src/main/adapters/platform/darwin'
import { createLinuxPlatform } from '@src/main/adapters/platform/linux'
import { cliCallsOn } from '@tests/fakes/cli-calls'
import { skipAllIf } from '@tests/support/skip'

const systems = [
  ['linux', 'bash', '.bash_profile', () => createLinuxPlatform(undefined, undefined, '/bin/bash')],
  ['darwin', 'zsh', '.zprofile', () => createMacPlatform()]
] as const

describe.each(systems)('%s mit der echten %s', (id, shell, profile, create) => {
  skipAllIf(process.platform !== id, `nur unter ${id}: startet die ${shell} des Systems`)
  let home: string
  let bin: string
  beforeEach(() => {
    home = mkdtempSync(join(tmpdir(), 'minimap-claude-fehlt-'))
    bin = join(home, 'bin')
    mkdirSync(bin)
    vi.stubEnv('HOME', home)
    vi.stubEnv('ZDOTDIR', home)
    // Nur die Ordner des Systems daneben: Auf dem Rechner kann ein echtes `claude` liegen.
    writeFileSync(join(home, profile), `export PATH="${bin}:/usr/bin:/bin"\n`)
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    chmodSync(bin, 0o755)
    rmSync(home, { recursive: true, force: true })
  })

  const listing = () => claudeCli(cliCallsOn(create()), id).listAgents()

  it('liegt nirgends etwas mit seinem Namen, fehlt es', async () => {
    expect(await create().claudeMissing()).toBe(true)
    await expect(listing()).rejects.toMatchObject({ failure: { kind: 'not-started' } })
  })

  it('sucht jedes Mal neu', async () => {
    const platform = create()
    expect(await platform.claudeMissing()).toBe(true)
    writeFileSync(join(bin, 'claude'), '#!/bin/sh\n', { mode: 0o755 })
    expect(await platform.claudeMissing()).toBe(false)
  })

  it('eine Datei ohne Ausführungsrecht ist da und startet nicht', async () => {
    writeFileSync(join(bin, 'claude'), '#!/bin/sh\n', { mode: 0o644 })
    expect(await create().claudeMissing()).toBe(false)
    await expect(listing()).rejects.toMatchObject({ failure: { kind: 'not-started' } })
  })

  it('ein Link ohne Ziel ist da und startet nicht', async () => {
    symlinkSync(join(home, 'weg'), join(bin, 'claude'))
    expect(await create().claudeMissing()).toBe(false)
    await expect(listing()).rejects.toMatchObject({ failure: { kind: 'not-started' } })
  })

  it('ein Ordner im PATH, den der Nutzer nicht einsehen darf, lässt es offen', async ({ skip }) => {
    writeFileSync(join(bin, 'claude'), '#!/bin/sh\n', { mode: 0o755 })
    chmodSync(bin, 0o000)
    skip(existsSync(join(bin, 'claude')), 'nur ohne die Rechte von root: root sieht in jeden Ordner')
    expect(await create().claudeMissing()).toBe(false)
    await expect(listing()).rejects.toMatchObject({ failure: { kind: 'not-started' } })
  })
})
