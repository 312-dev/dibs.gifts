import { DibsChecklist } from '@/shared/components/DibsChecklist';

export const metadata = {
  title: 'My Dibs - Popup',
  description: 'Popup view of your dibbed items',
};

/**
 * Popup page for the dibs list.
 * Renders a minimal layout with just the DibsChecklist component.
 */
export default function DibsPopupPage() {
  return (
    <div className="min-h-screen bg-base-100 p-4">
      <div className="card bg-base-100 shadow-xl border border-base-300">
        <DibsChecklist mode="popup" />
      </div>
    </div>
  );
}
