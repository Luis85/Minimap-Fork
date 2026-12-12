import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { unixProcesses, macSmokeProfile, runUnixSmoke } from '../../../scripts/lib/unix-smoke.mjs'

// Die Vorprüfung darf den Testläufer nicht mit process.exit beenden.
vi.mock('../../../scripts/lib/smoke.mjs', async (original) => ({
  ...(await original<object>()),
  fail(message: string) {
    throw new Error(message)
  }
}))

describe('Vor dem Start des Unix-Pakets (technik/45)', () => {
  it('nennt für ein fehlendes Paket den passenden Baubefehl', async () => {
    const missing = join(process.execPath, 'fehlt')
    await expect(runUnixSmoke(missing, false, 'darwin')).rejects.toThrow('npm run build:mac')
    await expect(runUnixSmoke(missing, false, 'linux')).rejects.toThrow('npm run build:linux')
  })

  it('weist ein vorhandenes Programm für ein anderes System vor der Fuse-Prüfung zurück', async () => {
    const platform = process.platform === 'darwin' ? 'linux' : 'darwin'
    await expect(runUnixSmoke(process.execPath, false, platform)).rejects.toThrow(
      platform === 'darwin' ? 'Der Starttest braucht macOS.' : 'Der Starttest braucht Linux.'
    )
  })
})

describe('Starttest des macOS-Pakets (technik/45)', () => {
  it('öffnet nur das Testprojekt und findet das nachgebaute claude auch nach dem Login', ({ onTestFinished }) => {
    const work = mkdtempSync(join(tmpdir(), 'minimap smoke-'))
    onTestFinished(() => rmSync(work, { recursive: true, force: true }))
    const { env, profile, project } = macSmokeProfile(work, true)
    expect(env.HOME).toBe(join(work, 'home'))
    expect(env.ZDOTDIR).toBe(env.HOME)
    expect(env.CFFIXED_USER_HOME).toBe(env.HOME)
    expect(env.CLAUDE_CONFIG_DIR).toBe(join(work, 'claude-home'))
    expect(env.PATH).toBe(`${join(work, 'bin')}:/usr/bin:/bin:/usr/sbin:/sbin`)
    expect(env).not.toHaveProperty('NODE_OPTIONS')
    expect(readFileSync(join(env.HOME, '.zshenv'), 'utf8')).toContain('unsetopt GLOBAL_RCS')
    expect(JSON.parse(readFileSync(join(profile, 'environments.json'), 'utf8'))).toEqual([
      { path: project, openedAt: expect.any(Number) }
    ])
    const fake = join(work, 'bin', 'claude')
    const agents = spawnSync(process.execPath, [fake, 'agents'], { encoding: 'utf8' })
    expect(JSON.parse(agents.stdout)).toMatchObject([{ cwd: project }])
    const attach = spawnSync(process.execPath, [fake, 'attach'], { encoding: 'utf8', timeout: 5000 })
    expect(attach.status).toBe(1)
    expect(attach.stdout).toBe('')
  })

  it('zählt nur die eigene Prozessgruppe und abgelöste Helfer des Testordners', () => {
    const ps = [
      '  101  101 /tmp/Minimap.app/Contents/MacOS/Minimap --user-data-dir=/tmp/test 1/Profil',
      '  102  101 /tmp/Minimap.app/Contents/Frameworks/Minimap Helper',
      '  103  103 /usr/local/bin/node /tmp/test 1/bin/claude attach',
      '  104  104 /tmp/Minimap.app/Contents/MacOS/Minimap --user-data-dir=/tmp/test 10/Profil',
      '  105  105 /usr/local/bin/node /tmp/test 10/bin/claude attach',
      '  106  106 /Applications/Minimap.app/Contents/MacOS/Minimap'
    ].join('\n')
    expect(unixProcesses(ps, 101, '/tmp/test 1').map(({ pid }) => pid)).toEqual([101, 102, 103])
  })
})
