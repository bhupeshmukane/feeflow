export default function PlaceholderPage({ title }) {
  return (
    <section className="mx-auto max-w-6xl">
      <p className="text-sm font-medium text-indigo-600">FeeFlow</p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
        {title}
      </h1>
      <p className="mt-3 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
        This section is coming soon.
      </p>
    </section>
  );
}
