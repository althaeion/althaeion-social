export const dynamic = 'force-dynamic';
// ALTHAEION (20/12) — page « Home » (Mixpost) : ce qui demande attention, la reserve de contenu, le programme, la regularite.
import { HomeComponent } from '@gitroom/frontend/components/home/home.component';
import { Metadata } from 'next';

export const metadata: Metadata = { title: 'Home', description: '' };

export default async function Page() {
  return (
    <div className="bg-newBgColorInner flex-1 min-w-0 flex-col flex p-[20px] gap-[12px] overflow-y-auto">
      <HomeComponent />
    </div>
  );
}
