import { Hero } from '@/components/hero';
import { Lab } from '@/components/lab';
import { SignalArmProvider } from '@/components/signal-arm';
import { Footer, Header, SignalModel } from '@/components/site';

export default function Home() {
  return (
    <SignalArmProvider>
      <div id="top">
        <Header />
        <main>
          <Hero />
          <SignalModel />
          <div className="lab" id="lab">
            <h2 className="section-title">The lab</h2>
            <p className="section-lede">
              Five presets, each driven by the same frame. Tweak a control, or
              arm a readout value and let it drive one. Then copy the result as
              JSX or as CSS variables.
            </p>
            <Lab />
          </div>
        </main>
        <Footer />
      </div>
    </SignalArmProvider>
  );
}
