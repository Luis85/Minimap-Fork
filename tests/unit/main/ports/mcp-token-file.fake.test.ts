import { memoryTokenFile } from '@tests/fakes/mcp-endpoint'
import { mcpTokenFileConformance } from '../../../mcp-token-file/conformance'

mcpTokenFileConformance('memoryTokenFile', () => memoryTokenFile())
