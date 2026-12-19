import Link from "next/link";

export const dynamic = "force-dynamic";

const ITEMS = [
  {
    title: "Farmakologi Dasar/Farmako (Kinetika + Dinamika)",
    kind: "MD",
    href: "/materi/farmakologi-dasar/farmako-kinetika-dinamika",
  },
  {
    title: "Farmakologi Dasar/Pengantar Farmakologi",
    kind: "MD",
    href: "/materi/farmakologi-dasar/pengantar-farmakologi",
  },
];

export default function FarmakologiDasarPage() {
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-6 py-10">
      <nav className="text-sm opacity-75">
        <Link href="/materi" className="hover:underline">Materi</Link>
        <span> / </span>
        <span>Farmakologi Dasar</span>
      </nav>
      <h1 className="text-2xl font-semibold">Farmakologi Dasar</h1>
      <section className="grid gap-4 sm:grid-cols-2">
        {ITEMS.map((item) => (
          <Link key={item.href} href={item.href} className="rounded-xl border p-5">
            <div className="text-xs uppercase opacity-60">{item.kind}</div>
            <div className="mt-1 text-base font-medium">{item.title}</div>
          </Link>
        ))}
      </section>
    </main>
  );
}
