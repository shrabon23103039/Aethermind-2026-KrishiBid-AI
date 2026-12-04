import { useTranslation } from 'react-i18next';
import BuyerDashboard from '../components/BuyerDashboard.js';
import SupplierDashboard from '../components/SupplierDashboard.js';
import { PageHeader } from '../components/ui.js';
import { useAuth } from '../lib/auth.js';

export default function DashboardPage() {
  const { t } = useTranslation();
  const user = useAuth((s) => s.user);

  const isFarmer = user?.role === 'farmer';

  return (
    <div className="space-y-6">
      <PageHeader
        kicker={isFarmer ? t('auth.farmer') : t('auth.buyer')}
        title={t('dash.greeting', { name: user?.name ?? '' })}
        subtitle={isFarmer ? t('dash.supplierSubtitle') : t('dash.buyerSubtitle')}
        demoBadge
      />

      {isFarmer ? <SupplierDashboard /> : <BuyerDashboard />}
    </div>
  );
}
