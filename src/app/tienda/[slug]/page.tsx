import type { Metadata } from 'next';
import Link from 'next/link';
import { Store } from 'lucide-react';
import LiveStoreCatalog from '@/components/LiveStoreCatalog';
import { getPublicSupabaseClient } from '@/lib/supabase';
import type { TiendaPublicaData } from '@/lib/types';

export const dynamic = 'force-dynamic';

async function fetchStoreBySlug(slug: string): Promise<TiendaPublicaData> {
  const supabase = getPublicSupabaseClient();
  const { data, error } = await supabase.rpc('obtener_catalogo_publico_empresa', {
    p_slug: slug.trim().toLowerCase(),
  });

  if (error || !data) {
    return { encontrada: false };
  }

  const parsed = data as TiendaPublicaData;
  if (!parsed.encontrada || !parsed.empresa) {
    return { encontrada: false };
  }

  return {
    ...parsed,
    tasa_ves:
      parsed.tasa_ves !== null && parsed.tasa_ves !== undefined ? Number(parsed.tasa_ves) : null,
    productos: (parsed.productos || []).map((p) => ({
      ...p,
      precio_base: Number(p.precio_base ?? 0),
      imagen_url: p.imagen_url ?? null,
      stock_disponible:
        p.stock_disponible !== null && p.stock_disponible !== undefined
          ? Number(p.stock_disponible)
          : null,
      presentaciones: (p.presentaciones || []).map((pr) => ({
        ...pr,
        factor_conversion: Number(pr.factor_conversion ?? 1),
        precio_venta:
          pr.precio_venta !== null && pr.precio_venta !== undefined
            ? Number(pr.precio_venta)
            : null,
      })),
    })),
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await fetchStoreBySlug(slug);
  if (!data.encontrada || !data.empresa) {
    return { title: 'Tienda no encontrada — FullVentasVenezuela' };
  }
  return {
    title: `${data.empresa.nombre} — Catálogo en Vivo | FullVentasVenezuela`,
    description: `Consulta disponibilidad y precios actualizados en vivo de ${data.empresa.nombre}.`,
  };
}

export default async function TiendaSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await fetchStoreBySlug(slug);

  if (!data.encontrada || !data.empresa) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg items-center justify-center px-6">
        <div className="w-full rounded-2xl border border-border bg-surface p-8 text-center shadow-sm">
          <Store className="mx-auto mb-3 h-10 w-10 text-text-secondary" />
          <h1 className="text-xl font-bold text-text-primary">Tienda no disponible</h1>
          <p className="mt-2 text-sm text-text-secondary">
            No encontramos una página activa para{' '}
            <code className="rounded bg-background px-1.5 py-0.5 text-primary">/tienda/{slug}</code>.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover"
          >
            Buscar otra tienda
          </Link>
        </div>
      </main>
    );
  }

  return (
    <LiveStoreCatalog
      slug={data.empresa.slug}
      initialEmpresa={data.empresa}
      initialTasaVes={data.tasa_ves ?? null}
      initialCategorias={data.categorias || []}
      initialProductos={data.productos || []}
    />
  );
}
