import {
  copyArtifactInput,
  copyArtifactResult,
  previewArtifactInput,
  previewArtifactResult
} from '../agent-inbox/artifacts'
import { request } from './define'

export const inboxArtifacts = {
  copy: request('inbox-artifacts.copy', { in: copyArtifactInput, out: copyArtifactResult }),
  preview: request('inbox-artifacts.preview', { in: previewArtifactInput, out: previewArtifactResult, reads: true })
}
