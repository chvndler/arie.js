import { pageMetadata } from '../metadata';
import { Readout } from '@/components/readout';
import { Lab } from '@/components/lab';
import { Footer, Header } from '@/components/site';
import { SignalArmProvider } from '@/components/signal-arm';

export const metadata = pageMetadata(
  '/playground',
  'Playground · arie.js',
  'Try interactive type, image effects and cursor trails. Adjust the motion and copy the React or CSS example.'
);

export default function Playground() {
  return (
    <SignalArmProvider>
      <div className="lab-page">
        <Header />
        <main id="lab">
          <Lab />
        </main>
        <Footer />
        <Readout />
      </div>
    </SignalArmProvider>
  );
}
