export const dynamic = 'force-dynamic';
import { Metadata } from 'next';
import { MetricoolAnalytics } from '@gitroom/frontend/components/metricool/analytics';
export const metadata: Metadata = {
  title: 'Analytics',
  description: '',
};
export default async function Index() {
  return <MetricoolAnalytics />;
}
