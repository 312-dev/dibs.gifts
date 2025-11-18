import { AppLayout } from '@/shared/components/AppLayout';

export default function TestPage() {
  return (
    <AppLayout user={{ name: 'Test User', email: 'test@example.com' }}>
      <div>Test Content</div>
    </AppLayout>
  );
}
