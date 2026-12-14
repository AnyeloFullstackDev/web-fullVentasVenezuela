import Link from 'next/link';

export const metadata = {
  title: 'Eliminación de Cuenta — FullVentasVenezuela',
};

export default function EliminarCuentaPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <article className="rounded-2xl border border-border bg-surface p-8 shadow-sm">
        <h1 className="text-2xl font-extrabold text-primary">
          Eliminación de Cuenta — FullVentasVenezuela
        </h1>
        <section className="mt-6 space-y-4 text-sm leading-relaxed text-text-secondary">
          <div>
            <h2 className="mb-1 text-base font-bold text-text-primary">Desde la app móvil</h2>
            <ol className="list-decimal space-y-1 pl-5">
              <li>Inicia sesión en FullVentasVenezuela.</li>
              <li>Abre <strong>Perfil → Privacidad y Cuenta</strong>.</li>
              <li>Pulsa <strong>Solicitar eliminación de mi cuenta</strong> y confirma.</li>
            </ol>
          </div>
          <div>
            <h2 className="mb-1 text-base font-bold text-text-primary">Fuera de la app</h2>
            <p>
              Envía un correo desde tu dirección registrada a{' '}
              <strong className="text-text-primary">soporte@fullventasvenezuela.com</strong> indicando
              tu correo y el nombre de tu empresa.
            </p>
          </div>
          <div>
            <h2 className="mb-1 text-base font-bold text-text-primary">Qué se elimina</h2>
            <p>
              El acceso a tu empresa y a tus canales de Telegram se revoca de inmediato. Los datos de
              identidad se depuran en un máximo de 30 días; los registros contables históricos pueden
              conservarse anonimizados por obligación legal o integridad de la empresa.
            </p>
          </div>
          <p className="pt-2">
            <Link href="/privacidad" className="font-semibold text-primary underline">
              Volver a Política de Privacidad
            </Link>
          </p>
        </section>
      </article>
    </main>
  );
}
