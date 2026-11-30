'use client';

import Link from 'next/link';
import { useLanguage } from '@/components/language-provider';
import { stopAssistance } from '@/actions/customer-assistance';

interface CustomerAssistanceBannerProps { companyName: string }

export function CustomerAssistanceBanner({ companyName }: CustomerAssistanceBannerProps) {
  const { t } = useLanguage();
  return (
    <aside aria-label={t('Mode client')} className="border-b bg-amber-50 px-4 py-3 text-sm text-amber-950">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2">
        <p className="w-full min-w-0 break-words sm:w-auto sm:flex-1"><strong>{t('Vous agissez pour')} : {companyName}</strong></p>
        <Link className="rounded px-2 py-2 underline underline-offset-4" href="/pro/act-as-customer">{t('Changer de client')}</Link>
        <form action={stopAssistance}><button className="rounded border border-current px-3 py-2 font-semibold" type="submit">{t('Revenir à mon compte')}</button></form>
      </div>
    </aside>
  );
}
