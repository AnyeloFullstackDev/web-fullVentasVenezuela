import Link from 'next/link';

export const metadata = {
  title: 'Política de Privacidad — FullVentasVenezuela',
};

export default function PrivacidadPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <article className="rounded-2xl border border-border bg-surface p-8 shadow-sm">
        <h1 className="text-2xl font-extrabold text-primary">
          Política de Privacidad — FullVentasVenezuela
        </h1>
        <p className="mt-1 text-xs text-text-secondary">Vigente desde diciembre de 2026</p>

        <section className="mt-6 space-y-4 text-sm leading-relaxed text-text-secondary">
          <div>
            <h2 className="mb-1 text-base font-bold text-text-primary">1. Datos que recopilamos</h2>
            <p>
              Recopilamos únicamente los datos necesarios para operar tu negocio: correo electrónico
              de acceso, datos comerciales de tu empresa, catálogo de productos, presentaciones,
              depósitos, tasas de cambio, movimientos de inventario, ventas y equipo autorizado.
            </p>
          </div>
          <div>
            <h2 className="mb-1 text-base font-bold text-text-primary">2. Seguridad y aislamiento</h2>
            <p>
              Los datos se protegen con aislamiento multi-empresa (Row Level Security en PostgreSQL),
              cifrado HTTPS/TLS en tránsito y tokens de sesión seguros. No incluimos SDKs de
              publicidad ni vendemos tus datos a terceros.
            </p>
          </div>
          <div>
            <h2 className="mb-1 text-base font-bold text-text-primary">3. Página web pública</h2>
            <p>
              Las páginas públicas (<code>/tienda/&lt;empresa&gt;</code>) muestran únicamente datos
              comerciales públicos (nombre, productos activos, precios de venta y disponibilidad).
              Nunca se exponen costos base, márgenes ni información interna.
            </p>
          </div>
          <div>
            <h2 className="mb-1 text-base font-bold text-text-primary">4. Eliminación de cuenta</h2>
            <p>
              Puedes solicitar la baja directamente en la app móvil (<strong>Perfil → Privacidad y Cuenta</strong>) o consultar las instrucciones en{' '}
              <Link href="/eliminar-cuenta" className="font-semibold text-primary underline">
                Eliminación de Cuenta
              </Link>
              .
            </p>
          </div>
        </section>
      </article>
    </main>
  );
}
