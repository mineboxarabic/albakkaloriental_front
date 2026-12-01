'use client';

import { useEffect, useState } from 'react';
import { useLanguage } from '@/components/language-provider';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { loadAssistanceCustomers, startAssistance, type AssistanceCustomer } from '@/actions/customer-assistance';

export function CustomerAssistanceSelector() {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const [customers, setCustomers] = useState<AssistanceCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  useEffect(() => {
    let current = true;
    const timer = setTimeout(() => {
      setLoading(true);
      setError(false);
      loadAssistanceCustomers(query).then(result => {
        if (current) setCustomers(result.customers);
      }).catch(() => { if (current) setError(true); })
        .finally(() => { if (current) setLoading(false); });
    }, 250);
    return () => { current = false; clearTimeout(timer); };
  }, [query]);

  async function select(id: string) {
    setPending(id);
    setError(false);
    const result = await startAssistance(id);
    if (result.ok) window.location.assign('/pro/products');
    else { setPending(null); setError(true); }
  }

  return (
    <section className="mx-auto max-w-3xl space-y-5 px-4 py-8">
      <h1 className="text-2xl font-bold">{t('Agir en tant que client')}</h1>
      <p className="text-base">{t('Sélectionnez un compte professionnel pour retrouver son catalogue, ses prix et ses commandes.')}</p>
      <p className="text-sm">{t('Vous utiliserez le panier du client. Les commandes resteront attribuées à votre compte administrateur.')}</p>
      <label className="block space-y-2">
        <span className="text-sm font-semibold">{t('Rechercher par société, nom ou e-mail')}</span>
        <Input value={query} maxLength={100} onChange={event => setQuery(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur(); }} type="search" enterKeyHint="search" />
      </label>
      {error && <p role="alert">{t('Accès impossible. Vérifiez votre connexion administrateur et réessayez.')}</p>}
      <div aria-live="polite" aria-busy={loading}>
        {loading ? <p>{t('Chargement...')}</p> : !error && (
          customers.length ? <ul className="divide-y rounded border bg-white">
            {customers.map(customer => <li key={customer.id} className="flex flex-col items-stretch gap-3 p-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1 break-words"><strong>{customer.companyName}</strong><p className="text-sm">{customer.contactName}</p><p className="text-sm">{customer.username ?? customer.email}</p></div>
              <Button className="min-h-11" disabled={pending !== null} onClick={() => select(customer.id)}>{t(pending === customer.id ? 'Chargement...' : 'Ouvrir le portail client')}</Button>
            </li>)}
          </ul> : <p>{t('Aucun compte professionnel disponible.')}</p>
        )}
      </div>
      <p className="text-sm">{t('Seuls les comptes actifs et vérifiés sont proposés. Affichage limité à 50 résultats : affinez la recherche si nécessaire.')}</p>
    </section>
  );
}
