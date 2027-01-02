import type { DialogsMessages } from '../de/dialogs'

export const dialogs: DialogsMessages = {
  attention: {
    overlay: (count) => (count === 1 ? '1 session needs you' : `${count} sessions need you`)
  },
  diagnostics: {
    startFailed: 'Could not start the recording.',
    stopFailed: 'Could not save the whole recording.',
    traceExportPending: 'A Chromium recording is still being saved.',
    traceExportTimeout: 'Chromium did not finish saving the trace before the deadline.',
    folderFailed: 'Could not open the diagnostics folder.',
    crashFolderFailed: 'Could not open the crash reports folder.'
  },
  updates: {
    restartPending: 'A restart was already requested. Try again later.',
    preparing: 'Preparing to restart…',
    restartFailed: 'Could not request a restart.',
    waiting:
      'Before installing the update, Minimap is checking for programs still running from the installation folder.',
    missed: 'Update not installed',
    missedDetail: (version) =>
      `Minimap is still running the previous version. You can download version ${version} from GitHub and install it manually.`,
    entryReady: (version) => `Update ready · ${version}`,
    entryNotice: (version) => `Update available · ${version}`,
    entryFailed: 'Update failed',
    entryCached: 'Update not yet verified',
    release: 'Open release on GitHub',
    download: 'Download on GitHub',
    nextQuit:
      'Minimap will install the update when you next quit, once no other programs are running from the installation folder.',
    unpacked: 'off (not an AppImage)',
    off: 'off (local build)',
    cached: (reason) =>
      reason ? `Update downloaded, not yet verified: ${reason}` : 'Update downloaded, not yet verified',
    unchecked: 'not checked yet',
    checking: 'Checking for updates…',
    current: 'Minimap is up to date.',
    available: (version) => `Update available: version ${version}`,
    downloading: (version) => `Downloading version ${version}…`,
    ready: (version) => `Update available: version ${version} is ready to install.`,
    failed: (reason) => `Update failed: ${reason}`,
    retry: 'Try again',
    close: 'Close',
    deferredBusy:
      'Minimap programs were still running at the last check. Minimap will check again before installing on quit.',
    deferredUnknown:
      'Minimap could not check running programs. Installation on quit will be postponed unless the check succeeds.'
  },
  updateFailure: {
    replaced: 'Update not confirmed. Minimap will restart with the new file.',
    restart: 'Update failed. Minimap will restart.',
    reasons: {
      'no-release': 'No release has been published yet',
      offline: 'No internet connection',
      unreachable: 'GitHub is unreachable',
      'rate-limited': 'Too many requests to GitHub',
      incomplete: 'Incomplete download',
      checksum: 'Checksum mismatch',
      invalid: 'Invalid update',
      install: 'Installation failed',
      busy: 'An active process is blocking the update',
      unknown: 'Unknown error'
    }
  },
  updateRestart: {
    message: 'Restart and update',
    processes: (names) =>
      `The update will stop these processes in the installation folder: ${names}. Running agents may lose their connection.`,
    unknown:
      'Could not identify running processes. The update will stop all processes in the installation folder, including servers for running agents.',
    cancel: 'Cancel'
  },
  about: {
    message: 'Minimap',
    detail: (minimap, electron, claude, updates) =>
      `Version ${minimap}\nElectron ${electron}\nClaude Code ${claude ?? 'not found'}\nUpdates: ${updates}`,
    logFolderFailed: 'Could not open the log folder.'
  },
  appStart: {
    failed: 'Minimap could not start.',
    detail: (reason, logFolder) => `${reason}\n\nLog: ${logFolder}`
  },
  noDisplay: {
    message: 'The running core has no display.',
    detail: 'It cannot open a window. Run "minimap stop" first, then start Minimap.'
  },
  uncaught: 'Unexpected error in the Minimap main process',
  quit: {
    nativeClosing: (count) =>
      count === 1 ? '1 agent task will be interrupted.' : count + ' agent tasks will be interrupted.',
    keepTerminals: 'Keep terminal sessions running',
    nativeDetail: 'Only terminal sessions can continue in the background. Agent session history will be saved.',
    stillRunning: (count) =>
      count === 1 ? 'Quit Minimap? 1 session is still working.' : `Quit Minimap? ${count} sessions are still working.`,
    stillRunningDetail: "Sessions you don't end keep running in the background. Minimap shows them again next time.",
    keep: 'Keep Running in Background',
    stopAll: (count) => (count === 1 ? 'End 1 Session' : `End ${count} Sessions`),
    stopping: (count) => (count === 1 ? 'Ending 1 session …' : `Ending ${count} sessions …`),
    cancel: 'Cancel',
    stopFailed: (count) => (count === 1 ? 'Could not end 1 session.' : `Could not end ${count} sessions.`),
    cancelled: 'Quit canceled.',
    alreadyStopped: (count) => (count === 1 ? '1 session has already ended.' : `${count} sessions have already ended.`),
    alreadyMoved: (count) => (count === 1 ? '1 sandbox has already moved.' : `${count} sandboxes have already moved.`),
    moveFailed: 'Could not move a sandbox.',
    stopFailedItem: (title, reason) => `"${title}": ${reason}`,
    staysOpen: 'Minimap stays open.'
  },
  /** Vor dem Abschalten einer Erweiterung mit laufender Arbeit (erweiterungen/08): Knopf und Frage mit „?“. */
  switchOff: (name: string) => `Turn off ${name}`,
  shells: {
    closing: (count) => (count === 1 ? '1 terminal will be closed.' : `${count} terminals will be closed.`),
    quit: (count) =>
      count === 1 ? 'Quit Minimap? 1 terminal will be closed.' : `Quit Minimap? ${count} terminals will be closed.`,
    quitButton: 'Quit Minimap',
    closeWindow: (count) =>
      count === 1 ? 'Close window? 1 terminal will be closed.' : `Close window? ${count} terminals will be closed.`,
    closeButton: 'Close window'
  },
  stop: {
    question: (title) => `End "${title}"?`,
    stillRunning: (title) => `"${title}" is still running. End it?`,
    canResume: 'The conversation is kept and can be resumed.',
    disconnects: 'The terminal will be disconnected.',
    failed: (title) => `Could not end "${title}".`
  },
  environment: {
    cannotOpen: 'This folder cannot be opened.',
    notAFolder: (path) => `Not a folder: ${path}`,
    notSaved: 'Could not save the list of folders.'
  },
  entryMenu: {
    openInStudio: 'Open in Studio',
    insert: 'Insert into Session',
    insertInto: (title) => `Insert into “${title}”`,
    newSession: 'New Session with File…',
    newSessionFiles: (count) => `New Session with ${count} Files…`,
    terminalHere: 'Open Terminal Here',
    /** When the file already stands in a pane, this entry activates it and the two “beside” entries are off (app-rahmen/39). */
    activatePane: 'Activate Pane',
    reload: 'Reload',
    openBeside: 'Open to the Right',
    openBelow: 'Open Below',
    openDefault: 'Open in Default App',
    copyPath: 'Copy Path',
    showInFolder: { darwin: 'Show in Finder', win32: 'Show in File Explorer', linux: 'Show in File Manager' },
    gone: 'This entry no longer exists.',
    openFailed: (reason) => `Could not open: ${reason}`,
    delete: 'Delete …'
  },
  runProgram: {
    question: (name) => `"${name}" can run a program. Open it anyway?`,
    detail:
      'Programs and scripts from a project can do anything you can do. Only open them if you know where they come from.',
    showInFolder: { darwin: 'Show in Finder', win32: 'Show in File Explorer', linux: 'Show in File Manager' },
    open: 'Open',
    cancel: 'Cancel'
  },
  link: {
    title: 'Open link?',
    detail: 'The text in the terminal names a different target than the link. This address would open:',
    shown: 'Text in the terminal:',
    open: 'Open in Browser'
  },
  leaveUnanswered: {
    message: 'The window is not responding.',
    detail: 'Unsaved changes in it are lost if you close it.',
    leave: 'Close Anyway',
    stay: 'Keep Open'
  },
  reloadUnanswered: {
    message: 'The window is not responding.',
    detail: 'Unsaved changes in it are lost if you reload it.',
    leave: 'Reload Anyway',
    stay: 'Do Not Reload'
  },
  crash: {
    message: 'The view crashed',
    detail: 'Your sessions keep running. “Reload” shows them again.',
    reload: 'Reload',
    close: 'Close Window'
  },
  unresponsive: {
    message: 'The view is not responding',
    detail: 'Your sessions keep running. “Reload” restarts the view, “Wait” gives it more time.',
    reload: 'Reload',
    wait: 'Wait'
  },
  loadFailed: {
    message: 'The view could not be loaded',
    detail: (logFolder) => `Your sessions keep running. The log says what happened:\n${logFolder}`,
    reload: 'Reload',
    close: 'Close Window'
  }
}
