import type { ReactNode } from 'react'

/** Title block shared by the inner pages */
export default function PageHeader({ title, intro, aside }: { title: string; intro: ReactNode; aside?: ReactNode }) {
  return (
    <header className="pt-32 md:pt-40 pb-12 md:pb-16 border-b border-borderc grid lg:grid-cols-12 gap-8 items-end">
      <div className="lg:col-span-8">
        <h1 className="wide font-black tracking-[-0.025em] leading-[0.95] text-[clamp(2.6rem,6vw,5rem)] max-w-[16ch]">{title}</h1>
        <p className="text-lg text-muted-fg mt-6 max-w-2xl leading-relaxed">{intro}</p>
      </div>
      {aside && <div className="lg:col-span-4 lg:justify-self-end">{aside}</div>}
    </header>
  )
}
