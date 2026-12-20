export const dynamic = 'force-dynamic';
import { SystemComponent } from '@gitroom/frontend/components/system/system.component';
import { Metadata } from 'next';

export const metadata: Metadata = { title: 'System status', description: '' };

export default async function Page() {
  return <SystemComponent />;
}
