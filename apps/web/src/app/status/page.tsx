import type { Metadata } from 'next';
import { StatusPage } from '@/features/status/status-page';

export const metadata: Metadata = {
  title: 'Status · My Planner',
};

export default function Page() {
  return <StatusPage />;
}
