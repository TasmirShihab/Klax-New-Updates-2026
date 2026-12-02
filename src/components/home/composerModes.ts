import type { MessageKey } from '../../i18n'
import { Globe, ImageIcon, Pencil, type LucideIcon } from 'lucide-react'

/**
 * The three things Klax can be asked to do. They live inside the composer
 * because choosing one changes what the box is for. Labels and placeholders
 * are message keys, never literals — this copy is translated.
 *
 * Icons come from Lucide, the set shadcn/ui ships, so the whole toolbar shares
 * one grid and one stroke weight.
 */
export type ComposerMode = {
  id: 'image' | 'write' | 'search'
  labelKey: MessageKey
  placeholderKey: MessageKey
  icon: LucideIcon
}

export const COMPOSER_MODES: ComposerMode[] = [
  {
    id: 'image',
    labelKey: 'composer.modes.image',
    placeholderKey: 'composer.placeholders.image',
    icon: ImageIcon,
  },
  {
    id: 'write',
    labelKey: 'composer.modes.write',
    placeholderKey: 'composer.placeholders.write',
    icon: Pencil,
  },
  {
    id: 'search',
    labelKey: 'composer.modes.search',
    placeholderKey: 'composer.placeholders.search',
    icon: Globe,
  },
]
