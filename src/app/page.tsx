import Link from 'next/link';
import {
  ArrowRight,
  BellRing,
  Bot,
  Check,
  QrCode,
  RefreshCw,
  ScanBarcode,
  ShieldCheck,
  Smartphone,
  Users,
} from 'lucide-react';

const PLAY_STORE_URL =
  process.env.NEXT_PUBLIC_PLAY_STORE_URL?.trim() ||
  'https://play.google.com/store/apps/details?id=com.fullventasvenezuela.app';

const APP_STORE_URL = process.env.NEXT_PUBLIC_APP_STORE_URL?.trim() || '';

const BILLING_URL =
  process.env.NEXT_PUBLIC_BILLING_URL?.trim() || 'https://pagos.fullventasvenezuela.com/planes';

const SOCIAL_LINKS = [
  {
    name: 'Instagram',
    handle: '@fullventasvenezuela',
    href:
      process.env.NEXT_PUBLIC_INSTAGRAM_URL?.trim() ||
      'https://instagram.com/fullventasvenezuela',
    badgeClass: 'bg-gradient-to-tr from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
      </svg>
    ),
  },
  {
    name: 'TikTok',
    handle: '@fullventasvenezuela',
    href:
      process.env.NEXT_PUBLIC_TIKTOK_URL?.trim() ||
      'https://tiktok.com/@fullventasvenezuela',
    badgeClass: 'bg-[#111111] text-white',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
      </svg>
    ),
  },
  {
    name: 'Facebook',
    handle: 'Full Ventas Venezuela',
    href:
      process.env.NEXT_PUBLIC_FACEBOOK_URL?.trim() ||
      'https://facebook.com/fullventasvenezuela',
    badgeClass: 'bg-[#1877F2] text-white',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
        <path d="M13.5 22v-8.2h2.76l.41-3.2H13.5V8.56c0-.93.26-1.56 1.59-1.56h1.7V4.14c-.3-.04-1.3-.14-2.48-.14-2.45 0-4.13 1.5-4.13 4.24v2.36H7.4v3.2h2.78V22h3.32z" />
      </svg>
    ),
  },
  {
    name: 'Telegram',
    handle: 'Comunidad y soporte',
    href:
      process.env.NEXT_PUBLIC_TELEGRAM_URL?.trim() ||
      'https://t.me/fullventasvenezuela',
    badgeClass: 'bg-[#229ED9] text-white',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
        <path d="M21.9 4.6c.2-.9-.6-1.6-1.5-1.3L2.8 10.1c-.9.3-.9 1.6 0 1.9l4.5 1.5 1.7 5.3c.2.7 1.1.9 1.6.4l2.5-2.4 4.6 3.4c.7.5 1.7.1 1.9-.7L21.9 4.6zM8.5 13.1l9.2-5.8-7.4 7.1-.3 2.9-1.5-4.2z" />
      </svg>
    ),
  },
  ...(process.env.NEXT_PUBLIC_WHATSAPP_URL?.trim()
    ? [
        {
          name: 'WhatsApp',
          handle: 'Atención directa',
          href: process.env.NEXT_PUBLIC_WHATSAPP_URL.trim(),
          badgeClass: 'bg-[#25D366] text-white',
          icon: (
            <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
              <path d="M20.52 3.48A11.82 11.82 0 0 0 12.06 0C5.49 0 .14 5.35.14 11.92c0 2.1.55 4.15 1.59 5.96L0 24l6.29-1.65a11.88 11.88 0 0 0 5.77 1.47h.01c6.57 0 11.92-5.35 11.92-11.92 0-3.18-1.24-6.18-3.47-8.42zM12.07 21.8h-.01a9.87 9.87 0 0 1-5.04-1.38l-.36-.21-3.73.98 1-3.64-.24-.37a9.84 9.84 0 0 1-1.52-5.26c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.13 1.03 7 2.9a9.82 9.82 0 0 1 2.89 7c0 5.45-4.44 9.87-9.89 9.87zm5.42-7.4c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35z" />
            </svg>
          ),
        },
      ]
    : []),
];

const FEATURES = [
  {
    icon: ScanBarcode,
    title: 'Escáner de código de barras',
    description:
      'Registra productos y suma artículos a tus ventas apuntando con la cámara del teléfono. Sin escribir en buscadores.',
  },
  {
    icon: RefreshCw,
    title: 'Tasa BCV automática y multimoneda',
    description:
      'Calcula precios al instante en USD y Bolívares con sincronización diaria automática de la tasa oficial BCV.',
  },
  {
    icon: QrCode,
    title: 'Tu tienda web con QR en tiempo real',
    description:
      'Comparte tu catálogo online con existencias en vivo y recibe pedidos con comprobante de Pago Móvil o transferencia.',
  },
  {
    icon: BellRing,
    title: 'Alertas push con sonido',
    description:
      'Recibe una notificación inmediata con timbre propio cada vez que un cliente realiza un pedido, incluso con la app cerrada.',
  },
  {
    icon: Users,
    title: 'Multi-depósito y equipo de cajeros',
    description:
      'Controla varias ubicaciones, existencias por presentación (unidades, cajas, bultos) y permisos separados para cajeros.',
  },
  {
    icon: Bot,
    title: 'Asistente IA por Telegram (Texto y Voz)',
    description:
      'Consulta inventario y registra movimientos enviando mensajes o notas de voz, siempre con confirmación antes de aplicar cambios.',
  },
];

const PLANS = [
  {
    name: 'Prueba Gratis',
    price: '$0',
    period: '30 días completos',
    highlight: false,
    features: [
      'Hasta 100 artículos · 1 depósito · 1 usuario',
      'Módulo de ventas incluido',
      'Escáner de código de barras con cámara',
      'Sin tarjeta de crédito para comenzar',
    ],
  },
  {
    name: 'Premium Básico',
    price: '$9',
    period: '/mes · $90/año',
    highlight: false,
    features: [
      'Hasta 500 artículos · 2 depósitos · 3 usuarios',
      'Multimoneda USD / Bs y tienda web con QR',
      'Escáner de código de barras incluido',
      'Asistente IA texto (300 consultas/mes)',
    ],
  },
  {
    name: 'Premium Pro',
    price: '$25',
    period: '/mes · $250/año',
    highlight: true,
    features: [
      'Hasta 5.000 artículos · 5 depósitos · 10 usuarios',
      'Tasa BCV automática diaria',
      'Escáner de barras + Tienda web + Push',
      'Asistente IA Texto + Voz (1.500/mes)',
    ],
  },
  {
    name: 'Premium Ultra',
    price: '$59',
    period: '/mes · $590/año',
    highlight: false,
    features: [
      'Operación multi-sucursal ampliada',
      'Hasta 100 depósitos y 100 usuarios',
      'Tasa BCV automática + Escáner + Tienda',
      'Asistente IA Texto + Voz (5.000/mes)',
    ],
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background text-text-primary">
      {/* Navbar oficial */}
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            <img
              src="/brand/logo.png"
              alt="Full Ventas Venezuela"
              className="h-11 w-11 shrink-0 rounded-full bg-[#000C2F] object-contain shadow-sm ring-1 ring-border"
            />
            <span className="text-base font-black tracking-tight text-text-primary sm:text-lg">
              Full Ventas Venezuela
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-semibold text-text-secondary md:flex">
            <a href="#funciones" className="transition hover:text-primary">
              Funciones
            </a>
            <a href="#planes" className="transition hover:text-primary">
              Planes
            </a>
            <a href="#descargar" className="transition hover:text-primary">
              Descargar
            </a>
            <a href="#redes" className="transition hover:text-primary">
              Redes
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <a
              href={BILLING_URL}
              className="hidden rounded-xl border border-border px-3.5 py-2 text-xs font-bold text-text-primary transition hover:bg-surface-subtle sm:inline-flex"
            >
              Planes
            </a>
            <a
              href="#descargar"
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-primary-hover sm:text-sm"
            >
              Descargar app
            </a>
          </div>
        </div>
      </header>

      <main>
        {/* Hero principal */}
        <section className="mx-auto max-w-6xl px-4 pt-8 pb-12 sm:px-6 sm:pt-12">
          <div className="overflow-hidden rounded-3xl border-2 border-primary/20 bg-gradient-to-br from-[#19312D] via-[#24443F] to-[#2C5A52] p-7 text-white shadow-xl sm:p-12">
            <div className="max-w-3xl space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-primary-soft">
                <ShieldCheck className="h-4 w-4" />
                30 días gratis · Hecho para comercios en Venezuela
              </div>

              <h1 className="text-3xl font-black leading-tight tracking-tight sm:text-5xl">
                Controla tu inventario, vende escaneando y cobra en USD o Bolívares desde tu teléfono
              </h1>

              <p className="max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">
                Full Ventas Venezuela reúne control de inventario multi-depósito, punto de venta con
                escáner de código de barras, tasa BCV automática, catálogo web con QR y asistente IA
                en una sola aplicación pensada para la realidad de tu negocio.
              </p>

              {/* Botones de descarga (Google Play + App Store) */}
              <div id="descargar" className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href={PLAY_STORE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-3 rounded-2xl bg-white px-5 py-3 text-text-primary shadow-md transition hover:scale-[1.01] hover:bg-primary-soft"
                >
                  <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" fill="currentColor">
                    <path d="M3.61 1.814L13.793 12 3.61 22.186a1.52 1.52 0 0 1-.485-1.12V2.934c0-.435.184-.83.485-1.12zm11.27 11.27l2.63 2.63-11.29 6.38 8.66-9.01zm3.76-2.12l2.19 1.24c.72.41.72 1.18 0 1.59l-2.19 1.24-2.88-2.88 2.88-2.88v1.69zM6.22 1.906l11.29 6.38-2.63 2.63-8.66-9.01z" />
                  </svg>
                  <div className="text-left leading-tight">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                      Disponible en
                    </span>
                    <span className="text-sm font-black">Google Play</span>
                  </div>
                </a>

                {APP_STORE_URL ? (
                  <a
                    href={APP_STORE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-3 rounded-2xl border-2 border-white/30 bg-white/10 px-5 py-3 text-white backdrop-blur transition hover:bg-white/20"
                  >
                    <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" fill="currentColor">
                      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83zM15.96 6.33c.68-.83 1.14-1.98 1.01-3.13-.98.04-2.17.65-2.87 1.48-.62.72-1.17 1.89-1.02 3.01 1.09.09 2.2-.53 2.88-1.36z" />
                    </svg>
                    <div className="text-left leading-tight">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-white/75">
                        Descárgala en
                      </span>
                      <span className="text-sm font-black">App Store</span>
                    </div>
                  </a>
                ) : (
                  <div className="inline-flex items-center gap-3 rounded-2xl border border-white/25 bg-white/10 px-5 py-3 text-white/90">
                    <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" fill="currentColor">
                      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83zM15.96 6.33c.68-.83 1.14-1.98 1.01-3.13-.98.04-2.17.65-2.87 1.48-.62.72-1.17 1.89-1.02 3.01 1.09.09 2.2-.53 2.88-1.36z" />
                    </svg>
                    <div className="text-left leading-tight">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-white/70">
                        Próximamente en
                      </span>
                      <span className="text-sm font-black">App Store (iOS)</span>
                    </div>
                  </div>
                )}

                <a
                  href={BILLING_URL}
                  className="inline-flex items-center gap-1.5 px-3 py-3 text-sm font-bold text-primary-soft underline-offset-4 transition hover:text-white hover:underline"
                >
                  Ver planes y pagos <ArrowRight className="h-4 w-4" />
                </a>
              </div>

              {/* Puntos clave de confianza */}
              <div className="grid grid-cols-2 gap-3 border-t border-white/15 pt-5 text-xs font-semibold text-white/90 sm:grid-cols-4">
                <div className="flex items-center gap-2">
                  <Smartphone className="h-4 w-4 text-primary-soft" />
                  30 días de prueba gratis
                </div>
                <div className="flex items-center gap-2">
                  <ScanBarcode className="h-4 w-4 text-primary-soft" />
                  Escáner incluido
                </div>
                <div className="flex items-center gap-2">
                  <RefreshCw className="h-4 w-4 text-primary-soft" />
                  Tasa BCV en tiempo real
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-primary-soft" />
                  Pago Móvil, Binance y Zinli
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Funciones principales */}
        <section id="funciones" className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-extrabold uppercase tracking-wider text-accent">
              Todo en una sola app
            </p>
            <h2 className="mt-1 text-2xl font-black tracking-tight text-text-primary sm:text-3xl">
              Diseñada para bodegas, abastos, distribuidoras y comercios venezolanos
            </h2>
            <p className="mt-2 text-sm text-text-secondary">
              Organiza tu catálogo, vende más rápido en mostrador y atiende pedidos por internet sin
              perder el control de tu stock ni un segundo.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-2xl border-2 border-border bg-surface p-6 shadow-xs transition hover:border-primary/40"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-extrabold text-text-primary">{feat.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
                    {feat.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Planes */}
        <section id="planes" className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-extrabold uppercase tracking-wider text-accent">
                Planes transparentes
              </p>
              <h2 className="mt-1 text-2xl font-black tracking-tight text-text-primary sm:text-3xl">
                Empieza gratis por 30 días y crece a tu ritmo
              </h2>
              <p className="mt-2 text-sm text-text-secondary">
                Paga fácilmente en Bolívares a tasa BCV por Pago Móvil (BDV, Banesco, Mercantil,
                Tesoro), Binance Pay o Zinli. Tus datos nunca se pierden.
              </p>
            </div>
            <a
              href={BILLING_URL}
              className="inline-flex items-center gap-2 self-start rounded-xl bg-primary px-5 py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-primary-hover sm:self-auto"
            >
              Ir al portal de planes <ArrowRight className="h-4 w-4" />
            </a>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={`flex flex-col justify-between rounded-2xl border-2 p-5 ${
                  plan.highlight
                    ? 'border-primary bg-primary-soft/45 shadow-md'
                    : 'border-border bg-surface shadow-xs'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-extrabold text-text-primary">{plan.name}</h3>
                    {plan.highlight && (
                      <span className="rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                        Popular
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-baseline gap-1.5">
                    <span className="text-3xl font-black text-primary">{plan.price}</span>
                    <span className="text-xs font-semibold text-text-secondary">{plan.period}</span>
                  </div>
                  <ul className="mt-4 space-y-2 border-t border-border pt-4 text-xs text-text-secondary">
                    {plan.features.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <a
                  href={plan.price === '$0' ? PLAY_STORE_URL : BILLING_URL}
                  target={plan.price === '$0' ? '_blank' : undefined}
                  rel={plan.price === '$0' ? 'noopener noreferrer' : undefined}
                  className={`mt-5 inline-flex w-full items-center justify-center rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
                    plan.highlight
                      ? 'bg-primary text-white hover:bg-primary-hover'
                      : 'border border-border bg-background text-text-primary hover:border-primary hover:text-primary'
                  }`}
                >
                  {plan.price === '$0' ? 'Descargar y probar gratis' : 'Activar este plan'}
                </a>
              </div>
            ))}
          </div>
        </section>

        {/* Redes sociales y contacto */}
        <section id="redes" className="mx-auto max-w-6xl px-4 py-10 pb-16 sm:px-6">
          <div className="rounded-3xl border-2 border-border bg-surface p-6 shadow-xs sm:p-8">
            <div className="max-w-2xl">
              <p className="text-xs font-extrabold uppercase tracking-wider text-accent">
                Comunidad y redes sociales
              </p>
              <h2 className="mt-1 text-2xl font-black tracking-tight text-text-primary">
                Síguenos para tutoriales, novedades y soporte directo
              </h2>
              <p className="mt-1.5 text-sm text-text-secondary">
                Conoce tips para sacarle el máximo provecho a tu inventario, nuevas funciones y
                actualizaciones de Full Ventas Venezuela.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {SOCIAL_LINKS.map((social) => (
                <a
                  key={social.name}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3.5 rounded-2xl border border-border bg-background p-4 transition hover:border-primary/40 hover:bg-surface"
                >
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl shadow-xs ${social.badgeClass}`}
                  >
                    {social.icon}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-text-primary">{social.name}</p>
                    <p className="truncate text-xs text-text-secondary">{social.handle}</p>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer oficial */}
      <footer className="border-t border-border bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-7 text-xs text-text-secondary sm:flex-row sm:px-6">
          <div className="flex items-center gap-2.5">
            <img
              src="/brand/logo.png"
              alt="Full Ventas Venezuela"
              className="h-7 w-7 rounded-full bg-[#000C2F] object-contain"
            />
            <span className="font-bold text-text-primary">Full Ventas Venezuela</span>
            <span>· Todos los derechos reservados</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 font-semibold">
            <a href={BILLING_URL} className="text-primary hover:underline">
              Planes y Suscripciones
            </a>
            <Link href="/privacidad" className="text-primary hover:underline">
              Política de Privacidad
            </Link>
            <Link href="/eliminar-cuenta" className="text-primary hover:underline">
              Eliminación de Cuenta
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
