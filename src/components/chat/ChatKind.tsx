import { FolderOpenDot, Repeat } from 'lucide-react'
import type { Project, Thread } from '../../lib/agentChat'

/**
 * What a chat belongs to, on its second line: the project it is filed in, or the
 * routine that ran it. An individual chat has none, and its row is shorter.
 */
export function chatKind(thread: Thread, project?: Project) {
  if (project) return { Icon: FolderOpenDot, label: project.name }
  if (thread.routine) return { Icon: Repeat, label: 'Routine run' }
  return null
}
