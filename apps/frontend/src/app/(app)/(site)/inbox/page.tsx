export const dynamic = 'force-dynamic';
import { Metadata } from 'next';
import { MetricoolInbox } from '@gitroom/frontend/components/metricool/inbox';
export const metadata: Metadata = {
  title: 'Inbox',
  description: '',
};
export default async function Index() {
  return <MetricoolInbox />;
}
