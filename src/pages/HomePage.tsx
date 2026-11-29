import Hero from '../components/Hero'
import About from '../components/About'
import Timeline from '../components/Timeline'

interface HomePageProps {
  onJoinClick: () => void
  ready?: boolean
}

export default function HomePage({ onJoinClick, ready = true }: HomePageProps) {
  return (
    <>
      <Hero onJoinClick={onJoinClick} ready={ready} />
      <About />
      <Timeline />
    </>
  )
}
