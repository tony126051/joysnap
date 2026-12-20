export type TemplateId = 'none' | 'comic-frame' | 'halftone' | 'speech-bubble' | 'burst'

export interface TemplateState {
  id: TemplateId
  text: string
}

export const TEMPLATE_IDS: TemplateId[] = [
  'none',
  'comic-frame',
  'halftone',
  'speech-bubble',
  'burst'
]

export const DEFAULT_TEMPLATE: TemplateState = {
  id: 'none',
  text: ''
}
