import { Hero } from '@/components/hero';
import { Lab } from '@/components/lab';
import { Footer, Header, SignalModel } from '@/components/site';

export default function Home() {
  return (
    <div id="top">
      <Header />
      <main>
        <Hero />
        <SignalModel />
        <div className="lab" id="lab">
          <h2 className="section-title">The lab</h2>
          <p className="section-lede">
            Five presets, each driven by the same frame. Tweak the controls,
            then copy the result as JSX or as CSS variables.
          </p>
          <Lab />
        </div>
      </main>
      <Footer />
    </div>
  );
}
