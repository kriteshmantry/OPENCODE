/** Solder-mask colour of the board the site is printed on */
export type Mask = 'purple' | 'black'

export const MASKS: Record<Mask, { label: string; swatch: string }> = {
  purple: { label: 'Purple mask', swatch: '#3d2366' },
  black: { label: 'Black mask', swatch: '#141316' },
}
