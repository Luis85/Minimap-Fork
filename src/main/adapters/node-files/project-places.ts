/**
 * Adapter des Ports `ProjectPlaces`: liest `.git` und `commondir`, ohne `git` zu starten und ohne etwas zu schreiben.
 * Fehlt der Git-Ordner, auf den ein Worktree zeigt (beschädigt, Laufwerk nicht verbunden), ist sein Projekt unbekannt.
 */
import { readdirSync, readFileSync, realpathSync, statSync } from 'node:fs'
import path from 'node:path'
import { gitdirTarget } from '../../../shared/git/git-location'
import type { ProjectPlaces, WorktreeLink, WorktreeLinks } from '../../ports/project-places'

type Kind = 'directory' | 'file' | 'missing' | 'unreadable'

function kindOf(file: string): Kind {
  try {
    return statSync(file).isDirectory() ? 'directory' : 'file'
  } catch (error) {
    const { code } = error as NodeJS.ErrnoException
    return code === 'ENOENT' || code === 'ENOTDIR' ? 'missing' : 'unreadable'
  }
}

function textOf(file: string): string | undefined {
  try {
    return readFileSync(file, 'utf8')
  } catch {
    return undefined
  }
}

function real(file: string): string {
  try {
    return realpathSync.native(file)
  } catch {
    return file
  }
}

/** Der nächste Ordner mit `.git` von `start` aufwärts und was `.git` dort ist. */
function checkoutOf(start: string): { folder: string; kind: Exclude<Kind, 'missing'> } | undefined {
  for (let folder = start; ;) {
    const kind = kindOf(path.join(folder, '.git'))
    if (kind !== 'missing') return { folder, kind }
    const parent = path.dirname(folder)
    if (parent === folder) return undefined
    folder = parent
  }
}

/** Ein bloßes Repository oder der Git-Ordner eines Submoduls: Beide haben keinen Hauptordner, dem ein Worktree folgt. */
const standsAlone = (common: string) =>
  ['config', 'config.worktree'].some((name) =>
    /^\s*(bare\s*=\s*true|worktree\s*=.*)\s*$/im.test(textOf(path.join(common, name)) ?? '')
  )

/** Der Git-Ordner, auf den die `.git`-Datei in `folder` zeigt. */
function gitDirOf(folder: string): string | undefined {
  const target = gitdirTarget(textOf(path.join(folder, '.git')) ?? '')
  return target && path.resolve(folder, target)
}

/** Der Hauptordner zur `.git`-Datei in `folder`; `own`: kein Worktree oder einer ohne Hauptordner (bares Repository). */
function mainFolderOf(folder: string): { main: string } | 'own' | undefined {
  const gitDir = gitDirOf(folder)
  if (!gitDir || kindOf(gitDir) !== 'directory') return undefined
  const link = path.join(gitDir, 'commondir')
  // Ohne `commondir` ist es ein Submodul oder ein ausgelagerter Git-Ordner, also ein eigenes Projekt.
  if (kindOf(link) === 'missing') return 'own'
  const shared = textOf(link)?.trim()
  const common = shared && path.resolve(gitDir, shared)
  if (!common || kindOf(common) !== 'directory') return undefined
  if (path.basename(common) === '.git') return { main: path.dirname(real(common)) }
  // Ein ausgelagerter Git-Ordner (`--separate-git-dir`) nennt sein Hauptprojekt nicht.
  return standsAlone(common) ? 'own' : undefined
}

/** Der Ordner, auf den der Eintrag `admin` eines Worktrees (`.git/worktrees/<name>`) zurückzeigt. */
function backOf(admin: string): string | undefined {
  const back = textOf(path.join(admin, 'gitdir'))?.trim()
  if (!back) return undefined
  const dotGit = path.resolve(admin, back)
  return path.basename(dotGit) === '.git' ? real(path.dirname(dotGit)) : undefined
}

/** Nennt der Git-Ordner von `main` den Worktree in `folder` unter demselben Eintrag, auf den dessen `.git` zeigt? */
function isLinkedBack(folder: string, main: string): boolean {
  const admin = real(gitDirOf(folder) ?? '')
  const git = path.join(main, '.git')
  // Ein Eintrag anderswo, etwa im Ordner selbst, wäre nur die Aussage des Ordners über sich.
  return (
    kindOf(git) === 'directory' && path.dirname(admin) === path.join(real(git), 'worktrees') && backOf(admin) === folder
  )
}

function linkOf(start: string): WorktreeLink {
  const from = real(start)
  const checkout = checkoutOf(from)
  if (!checkout || checkout.kind === 'directory') return { kind: 'own' }
  const found = checkout.kind === 'file' ? mainFolderOf(checkout.folder) : undefined
  if (found === 'own') return { kind: 'own' }
  if (!found || !isLinkedBack(checkout.folder, found.main)) return { kind: 'unknown' }
  const counterpart = path.join(found.main, path.relative(checkout.folder, from))
  return { kind: 'worktree', folder: checkout.folder, counterpart }
}

/** Die Namen in `folder`; `[]`, wenn er fehlt oder sich nicht lesen lässt. */
function namesIn(folder: string): string[] {
  try {
    return readdirSync(folder)
  } catch {
    return []
  }
}

function worktreesOf(main: string): string[] {
  const list = path.join(main, '.git', 'worktrees')
  const own = real(main)
  return namesIn(list).flatMap((name) => {
    const folder = backOf(path.join(list, name))
    if (folder === undefined) return []
    const link = linkOf(folder)
    return link.kind === 'worktree' && link.folder === folder && link.counterpart === own ? [folder] : []
  })
}

export const projectPlaces: ProjectPlaces & WorktreeLinks = {
  linkOf,
  worktreesOf,
  realPath: real,
  counterpart(start) {
    const from = real(start)
    const checkout = checkoutOf(from)
    if (!checkout || checkout.kind === 'directory') return start
    const found = checkout.kind === 'file' ? mainFolderOf(checkout.folder) : undefined
    if (found === 'own') return start
    return found && path.join(found.main, path.relative(checkout.folder, from))
  }
}
