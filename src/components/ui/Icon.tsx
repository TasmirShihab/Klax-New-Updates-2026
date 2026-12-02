type IconProps = {
  src: string
  alt?: string
  /** Box size in px — matches the 16 / 20 / 32 icon sizes used in Figma. */
  size?: number
  className?: string
}

/**
 * Renders an exported Figma SVG at a fixed box size. Icons ship as flat SVGs
 * with baked-in colour, so they are not currentColor-tintable yet; that is a
 * design-system follow-up (see design/DESIGN_SYSTEM.md).
 */
export function Icon({ src, alt = '', size = 20, className }: IconProps) {
  return (
    <img
      src={src}
      alt={alt}
      aria-hidden={alt === '' || undefined}
      width={size}
      height={size}
      className={className}
      style={{ width: size, height: size, display: 'block' }}
    />
  )
}

type TintIconProps = {
  src: string
  /** Box size in px — matches the 16 / 20 / 32 icon sizes used in Figma. */
  size?: number
  className?: string
}

/**
 * An exported Figma SVG rendered as a mask filled with `currentColor`, so the
 * glyph inherits its colour from the control around it.
 *
 * The SVGs ship with their colour baked in, which means an `<img>` can never
 * respond to hover, active or disabled state — the button could only change its
 * background while the glyph stayed put. Masking keeps the drawn geometry
 * exactly as exported and hands colour back to CSS. Purely decorative: the
 * control that owns it supplies the accessible name.
 */
export function TintIcon({ src, size = 20, className = '' }: TintIconProps) {
  // Two traps here, both of which silently drop the declaration and leave a
  // filled square where the glyph should be:
  //   1. the `mask` shorthand does not parse reliably, so use longhands;
  //   2. Vite inlines small SVGs as data URIs, and an unquoted
  //      `url(data:image/svg+xml,<svg …>)` is invalid CSS — hence the quotes.
  const url = `url("${src.replaceAll('"', '\\"')}")`
  const maskStyle = {
    maskImage: url,
    WebkitMaskImage: url,
    maskSize: 'contain',
    WebkitMaskSize: 'contain',
    maskRepeat: 'no-repeat',
    WebkitMaskRepeat: 'no-repeat',
    maskPosition: 'center',
    WebkitMaskPosition: 'center',
  } as const

  return (
    <span
      aria-hidden
      className={`block shrink-0 bg-current ${className}`}
      style={{ width: size, height: size, ...maskStyle }}
    />
  )
}
