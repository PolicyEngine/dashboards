'use client';

import { PolicyEngineHeader } from '@policyengine/ui-kit';

export default function Page() {
  return (
    <>
      <PolicyEngineHeader country="__COUNTRY__" />
      <main className="mx-auto max-w-5xl p-6">
        <h1 className="text-2xl font-semibold">__TITLE__</h1>
        <p>This page is a template. Replace this text with the dashboard: what it answers, for whom, and the main result. The check of this repository opens every view listed in views.json, so add each new page or tab there.</p>
        <a className="underline" href={`${process.env.NEXT_PUBLIC_BASE_PATH}/method/`}>Method</a>
      </main>
    </>
  );
}
