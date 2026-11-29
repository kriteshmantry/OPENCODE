import type { ReactNode } from 'react'

/**
 * One section of the club's datasheet. The datasheet section name sits in a
 * sticky margin on wide screens, so the reader always knows which part of
 * the document they are in; the content takes the remaining columns.
 */
export function DatasheetBlock({
  name,
  id,
  children,
  className = '',
}: {
  name: string
  id?: string
  children: ReactNode
  className?: string
}) {
  return (
    <section id={id} className={`grid lg:grid-cols-12 gap-x-8 gap-y-5 py-16 md:py-20 border-t border-borderc scroll-mt-20 ${className}`}>
      <div className="lg:col-span-3">
        <p className="lg:sticky lg:top-24 flex items-center gap-2.5 text-sm text-muted-fg">
          <span className="pad" aria-hidden="true" />
          {name}
        </p>
      </div>
      <div className="lg:col-span-9 min-w-0">{children}</div>
    </section>
  )
}

export function SectionTitle({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <h2 className={`wide font-extrabold tracking-[-0.02em] leading-[1.02] text-[clamp(2rem,4.2vw,3.6rem)] max-w-[18ch] ${className}`}>
      {children}
    </h2>
  )
}
