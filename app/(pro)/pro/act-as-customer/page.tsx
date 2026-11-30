import { redirect } from 'next/navigation';
import { loadAssistanceCustomers } from '@/actions/customer-assistance';
import { CustomerAssistanceSelector } from '@/components/pro/customer-assistance-selector';

export default async function ActAsCustomerPage() {
  try { await loadAssistanceCustomers(''); }
  catch { redirect('/pro/account'); }
  return <CustomerAssistanceSelector />;
}
