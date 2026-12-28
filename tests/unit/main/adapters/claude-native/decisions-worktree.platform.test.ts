/** Dateien in einem Worktree des Projekts und die Gründe einer Ablehnung (remote-control/200). */
import { link, mkdir, symlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { catalogueTexts } from '@src/shared/prompts/text-of'
import { nativeRefusals } from '@src/shared/sessions/native-values'
import { actionId, writeFileInput, root, cwd, request, answer, setup, allowed, reasonFor } from './decisions.testutil'

describe('Dateien in einem Worktree des Projekts (remote-control/200)', () => {
  const place = '.claude/worktrees/feature-x'
  const editInput = (file_path: string) => ({ file_path, old_string: 'Alt', new_string: 'Neu' })

  it.each([
    ['Write', (file_path: string) => ({ ...writeFileInput, file_path })],
    ['Edit', editInput]
  ] as const)('%s fragt an und läuft nach der Zustimmung', async (name, inputFor) => {
    const channel = setup()
    const file = join(cwd, place, 'notiz.md')
    await mkdir(join(cwd, place), { recursive: true })
    channel.control(request(name, inputFor(file)))
    expect(channel.card()).toMatchObject({ kind: 'file', subject: file, files: [{ path: `${place}/notiz.md` }] })
    expect(await channel.answer(answer(channel.card(), 'approve'))).toEqual({ value: true })
    expect(channel.response()).toEqual(allowed(inputFor(file)))
    expect(channel.refusal(actionId)).toBeUndefined()
  })

  it.each([
    '.claude/settings.json',
    '.claude/worktrees',
    '.claude/worktrees/notiz.md',
    '.Claude/Worktrees/x/notiz.md',
    '.claude/hooks/worktrees/x/a.md',
    'unter/.claude/worktrees/x/a.md',
    '.claude/worktrees/.git/a.md',
    `${place}/.git`,
    `${place}/.GIT/config`,
    `${place}/.claude.json`,
    `${place}/.claude/settings.json`,
    `${place}/.CLAUDE/Settings.json`,
    `${place}/.claude/worktrees/y/a.md`
  ])('hält %s gesperrt und nennt dem Agenten den Grund', (file_path) => {
    const channel = setup()
    channel.control(request('Write', { ...writeFileInput, file_path }))
    expect(channel.updates).toEqual([])
    expect(channel.response()).toEqual(reasonFor('claude.result.refused.protected'))
    expect(channel.refusal(actionId)).toBe('protected')
  })

  it('lehnt .. im Worktree ab', () => {
    const channel = setup()
    channel.control(request('Write', { ...writeFileInput, file_path: `${place}/../../settings.json` }))
    expect(channel.updates).toEqual([])
    expect(channel.response()).toEqual(reasonFor('claude.result.refused.outside'))
  })

  it.each(['Ordnerverweis', 'Mehrfachverlinkung', 'Worktree als Verweis'])(
    'lehnt auch nach der Zustimmung ab: %s',
    async (kind) => {
      const outside = join(root, 'außen')
      const tree = join(cwd, place)
      await mkdir(outside)
      await writeFile(join(outside, 'notiz.md'), 'Bestehend')
      const directory = process.platform === 'win32' ? 'junction' : 'dir'
      let path = join(tree, 'notiz.md')
      if (kind === 'Worktree als Verweis') {
        await mkdir(join(cwd, '.claude/worktrees'), { recursive: true })
        await symlink(outside, tree, directory)
      } else await mkdir(tree, { recursive: true })
      if (kind === 'Mehrfachverlinkung') await link(join(outside, 'notiz.md'), path)
      if (kind === 'Ordnerverweis') {
        await symlink(outside, join(tree, 'unter'), directory)
        path = join(tree, 'unter', 'notiz.md')
      }
      const channel = setup()
      channel.control(request('Edit', editInput(path)))
      await channel.answer(answer(channel.card(), 'approve'))
      expect(channel.response()).toEqual(reasonFor('claude.result.refused.linked'))
      expect(channel.refusal(actionId)).toBe('linked')
    }
  )
})

describe('Gründe einer Ablehnung (remote-control/200)', () => {
  it('unterscheidet die Ablehnung des Nutzers von der eigenen', async () => {
    const channel = setup()
    channel.control(request('Write', writeFileInput))
    await channel.answer(answer(channel.card(), 'deny'))
    expect(channel.response()).toEqual(reasonFor('claude.result.denied'))
    expect(channel.refusal(actionId)).toBeUndefined()
  })

  it.each([
    ['outside', 'Write', { ...writeFileInput, file_path: '../a.txt' }],
    ['unsupported', 'Bash', { command: 'pwd', run_in_background: true }],
    ['unsupported', 'Write', { ...writeFileInput, content: 'x'.repeat(262145) }]
  ] as const)('nennt %s ohne Anfrage', (reason, name, input) => {
    const channel = setup('approval', true)
    channel.control(request(name, input))
    expect(channel.response()).toEqual(reasonFor(`claude.result.refused.${reason}`))
    expect(channel.refusal(actionId)).toBe(reason)
  })

  it('nennt einen fehlenden Ordner, den der Agent selbst anlegen kann', async () => {
    const channel = setup()
    channel.control(request('Write', { ...writeFileInput, file_path: 'neu/a.md' }))
    await channel.answer(answer(channel.card(), 'approve'))
    expect(channel.response()).toEqual(reasonFor('claude.result.refused.missing-folder'))
  })

  it('sagt in beiden Sprachen, dass nicht der Nutzer abgelehnt hat', () => {
    for (const reason of nativeRefusals) {
      expect(catalogueTexts('de')(`claude.result.refused.${reason}`)).toContain('nicht der Nutzer')
      expect(catalogueTexts('en')(`claude.result.refused.${reason}`)).toContain('not the user')
    }
  })
})
