'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, Store } from 'lucide-react';

function normalizarSlug(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default function HomePage() {
  const router = useRouter();
  const [nombreEmpresa, setNombreEmpresa] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const slug = normalizarSlug(nombreEmpresa);
    if (!slug) return;
    router.push(`/tienda/${encodeURIComponent(slug)}`);
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-6 py-16">
      <div className="w-full rounded-2xl border border-border bg-surface p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Store className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-text-primary">
              FullVentasVenezuela
            </h1>
            <p className="text-sm text-text-secondary">
              Catálogos comerciales con inventario en tiempo real
            </p>
          </div>
        </div>

        <p className="mb-6 text-sm leading-relaxed text-text-secondary">
          Cada empresa registrada en FullVentasVenezuela cuenta automáticamente con su página web
          activa en <code className="rounded bg-background px-1.5 py-0.5 text-primary">/tienda/nombre-empresa</code>.
          Los precios y existencias se actualizan al instante cuando se registra una venta o movimiento.
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
            <input
              type="text"
              value={nombreEmpresa}
              onChange={(e) => setNombreEmpresa(e.target.value)}
              placeholder="Escribe el nombre de la empresa (ej: Omagon)"
              className="w-full rounded-xl border border-border bg-background py-3 pl-10 pr-4 text-sm text-text-primary outline-none transition focus:border-primary focus:bg-surface"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover"
          >
            Ver catálogo
          </button>
        </form>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5 text-xs text-text-secondary">
          <span>Actualización en vivo vía Supabase Realtime</span>
          <div className="flex gap-4">
            <Link href="/privacidad" className="font-medium text-primary hover:underline">
              Política de Privacidad
            </Link>
            <Link href="/eliminar-cuenta" className="font-medium text-primary hover:underline">
              Eliminación de Cuenta
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
