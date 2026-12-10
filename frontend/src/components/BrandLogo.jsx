// Free Mobility brand: the owner's stretching silhouette (the app icon) and
// the app name. No openGym lockup or dumbbell in the user-facing opening.

export function BrandMark({ height = 24, className, style }) {
  return (
    <img className={className} src="/icon-180.png" alt="" aria-hidden="true"
      width={height} height={height} style={{ flex: 'none', borderRadius: Math.max(4, height * 0.22), ...style }} />
  )
}

export default function BrandLogo({ size = 34, as: Tag = 'span', className = '', style }) {
  return (
    <Tag className={('brand-lockup ' + className).trim()} dir="ltr" style={{ fontSize: size, display: 'inline-flex', alignItems: 'center', gap: size * 0.28, ...style }}>
      <BrandMark height={size * 1.15} />
      <span>Free Mobility</span>
    </Tag>
  )
}
