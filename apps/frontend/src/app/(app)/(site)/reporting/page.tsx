export const dynamic = 'force-dynamic';
import { Metadata } from 'next';
import { MetricoolReporting } from '@gitroom/frontend/components/metricool/reporting';
export const metadata: Metadata = {
  title: 'Reporting',
  description: '',
};
export default async function Index() {
  return <MetricoolReporting />;
}
