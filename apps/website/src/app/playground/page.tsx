import { Readout } from '@/components/readout';
import { Lab } from '@/components/lab';
import { Footer, Header } from '@/components/site';

export default function Playground() {
  return (
    <div className="lab-page">
      <Header />
      <main id="lab">
        <Lab />
      </main>
      <Footer />
      <Readout />
    </div>
  );
}
