import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'FullVentasVenezuela — Catálogos en Vivo',
  description:
    'Consulta precios actualizados y disponibilidad de inventario en tiempo real de comercios en Venezuela.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-background text-text-primary antialiased">
        {children}
      </body>
    </html>
  );
}
