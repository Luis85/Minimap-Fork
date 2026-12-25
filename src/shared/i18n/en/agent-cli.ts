import type { Messages } from '../de'

export const agentCli: Messages['agentCli'] = {
  usage: 'Usage',
  commands: 'Commands',
  options: 'Options',
  none: 'none',
  input: 'Input',
  example: 'Example',
  fixed: {
    body: 'Whole input as one JSON object instead of the flags',
    json: 'Answer as one line of JSON',
    folder: 'Folder of the call (default: working folder)',
    out: 'Image to this file, - for stdout',
    help: 'Help'
  },
  reasons: { 'out-failed': 'image not written' }
}
