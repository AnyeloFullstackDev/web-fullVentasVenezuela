import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Full Ventas Venezuela — Inventario, Ventas y Tienda Web en Vivo',
  description:
    'App móvil y web para comercios en Venezuela: inventario multi-depósito, ventas con escáner de código de barras, tasa BCV automática, pedidos web con QR y asistente IA.',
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
