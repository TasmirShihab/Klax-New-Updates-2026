/**
 * Files shared in a conversation, by name: what kind each one is, and a
 * preview for the sample images. A real build would read the type and the
 * preview from the upload itself.
 */
import berlinMap from '../assets/img/samples/berlin-map.svg'
import pipelineChart from '../assets/img/samples/pipeline-chart.svg'
import q3Board from '../assets/img/samples/q3-board.svg'

export type FileKind = 'image' | 'pdf' | 'doc' | 'sheet'

/** The kind a file is, from its name. Anything unknown counts as a document. */
export function fileKind(name: string): FileKind {
  const ext = name.split('.').pop()?.toLowerCase() ?? ''
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(ext)) return 'image'
  if (ext === 'pdf') return 'pdf'
  if (['xlsx', 'xls', 'csv'].includes(ext)) return 'sheet'
  return 'doc'
}

/** The Library's type filter, in order. */
export const KIND_LABEL: Record<FileKind, string> = { image: 'Images', pdf: 'PDFs', doc: 'Documents', sheet: 'Spreadsheets' }

/** Previews of the sample images, by file name. */
const PREVIEW: Record<string, string> = {
  'Berlin fintech map.png': berlinMap,
  'Pipeline by stage.png': pipelineChart,
  'Q3 planning board.jpg': q3Board,
}

export const previewOf = (name: string): string | undefined => PREVIEW[name]
