import { Readout } from '@/components/readout';
import { Lab } from '@/components/lab';
import { Footer, Header } from '@/components/site';

export default function Home() {
  return (
    <>
      <Header />
      <main id="lab">
        <Lab />
      </main>
      <Footer />
      <Readout />
    </>
  );
}
