import { DibsChecklist } from '@/shared/components/DibsChecklist';

export const metadata = {
  title: 'My Dibs - Popup',
  description: 'Popup view of your dibbed items',
};

/**
 * Popup page for the dibs list.
 * Renders a minimal layout with just the DibsChecklist component.
 * Uses full viewport height for optimal list viewing.
 */
export default function DibsPopupPage() {
  return (
    <div className="h-screen flex flex-col bg-base-200">
      <DibsChecklist mode="popup" />
    </div>
  );
}
