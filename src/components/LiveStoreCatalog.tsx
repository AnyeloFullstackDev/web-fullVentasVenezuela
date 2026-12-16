'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ImagePlus,
  MapPin,
  MessageCircle,
  Minus,
  Package,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { getPublicSupabaseClient } from '@/lib/supabase';
import { evaluateStoreSchedule } from '@/lib/schedule';
import type { EmpresaPublicaInfo, ProductoPublico } from '@/lib/types';

const MEDIA_BASE_URL = (
  process.env.NEXT_PUBLIC_MEDIA_SERVER_URL || 'http://localhost:4100'
).replace(/\/+$/, '');

type MetodoPago = 'pago_movil' | 'transferencia' | 'efectivo';

const METODO_PAGO_LABELS: Record<MetodoPago, string> = {
  pago_movil: 'Pago Movil',
  transferencia: 'Transferencia bancaria',
  efectivo: 'Efectivo / Acordar al entregar',
};

type PedidoConfirmado = {
  codigoPedido: string;
  totalMoneda: number;
  totalVes: number | null;
  moneda: string;
  comprobanteSubido: boolean;
  whatsappUrl: string;
  mensaje: string;
  avisoComprobante?: string;
};

type Props = {
  slug: string;
  initialEmpresa: EmpresaPublicaInfo;
  initialTasaVes: number | null;
  initialCategorias: { id: string; nombre: string }[];
  initialProductos: ProductoPublico[];
};

function resolveImageUrl(imagenUrl: string | null | undefined): string | null {
  if (!imagenUrl) return null;
  if (/^https?:\/\//i.test(imagenUrl)) return imagenUrl;
  const normalized = imagenUrl.startsWith('/') ? imagenUrl : `/${imagenUrl}`;
  return `${MEDIA_BASE_URL}${normalized}`;
}

function formatBs(value: number): string {
  return value.toLocaleString('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function normalizeWhatsappDigits(telefono: string | null | undefined): string | null {
  if (!telefono) return null;
  let digits = telefono.replace(/[^0-9]/g, '');
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    digits = `58${digits.slice(1)}`;
  } else if (digits.length === 10 && /^4(12|14|16|24|26)/.test(digits)) {
    digits = `58${digits}`;
  }
  return digits.length >= 10 ? digits : null;
}

function buildWhatsappUrl(telefono: string | null | undefined, message: string): string {
  const digits = normalizeWhatsappDigits(telefono);
  const encoded = encodeURIComponent(message);
  if (digits) {
    return `https://wa.me/${digits}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}

function sortProducts(list: ProductoPublico[]): ProductoPublico[] {
  return [...list].sort((a, b) => {
    if (a.agotado !== b.agotado) return a.agotado ? 1 : -1;
    return a.nombre.localeCompare(b.nombre, 'es');
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  const readRaw = () =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') resolve(reader.result);
        else reject(new Error('No se pudo leer el archivo de imagen.'));
      };
      reader.onerror = () => reject(new Error('Error leyendo el comprobante.'));
      reader.readAsDataURL(file);
    });

  if (typeof document === 'undefined' || file.size <= 350 * 1024) {
    return readRaw();
  }

  return new Promise<string>((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxDim = 1400;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          readRaw().then(resolve, reject);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.84);
        URL.revokeObjectURL(objectUrl);
        resolve(compressed);
      } catch {
        URL.revokeObjectURL(objectUrl);
        readRaw().then(resolve, reject);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      readRaw().then(resolve, reject);
    };
    img.src = objectUrl;
  });
}

function formatWhatsappOrderMessage(params: {
  empresaNombre: string;
  codigoPedido: string;
  clienteNombre: string;
  items: { nombre: string; unidad_medida: string; cantidad: number; subtotal: number }[];
  moneda: string;
  totalMoneda: number;
  totalVes: number | null;
  tasaVes: number | null;
  metodoPago: MetodoPago;
  bancoOrigen: string;
  referenciaPago: string;
  comprobanteSubido: boolean;
  fueraDeHorario?: string | null;
}): string {
  const sep = '------------------------------';
  const lineas: string[] = [
    `*NUEVO PEDIDO WEB #${params.codigoPedido}*`,
    `Comercio: ${params.empresaNombre}`,
  ];

  if (params.clienteNombre.trim()) {
    lineas.push(`Cliente: ${params.clienteNombre.trim()}`);
  }

  lineas.push(sep);
  lineas.push('*Detalle del pedido:*');

  for (const item of params.items) {
    const subBs =
      params.tasaVes && params.moneda !== 'VES'
        ? ` (${formatBs(item.subtotal * params.tasaVes)} Bs.)`
        : '';
    lineas.push(
      `- ${item.cantidad} ${item.unidad_medida} x ${item.nombre}: ${item.subtotal.toFixed(2)} ${params.moneda}${subBs}`
    );
  }

  lineas.push(sep);
  lineas.push(`*TOTAL A PAGAR: ${params.totalMoneda.toFixed(2)} ${params.moneda}*`);
  if (params.totalVes !== null && params.moneda !== 'VES') {
    lineas.push(
      `Equivalente: *${formatBs(params.totalVes)} Bs.*` +
        (params.tasaVes ? ` (Tasa: ${formatBs(params.tasaVes)} Bs./${params.moneda})` : '')
    );
  }

  lineas.push(sep);
  lineas.push('*Pago reportado:*');
  lineas.push(`Metodo: ${METODO_PAGO_LABELS[params.metodoPago]}`);

  if (params.metodoPago !== 'efectivo') {
    if (params.bancoOrigen.trim()) {
      lineas.push(`Banco origen: ${params.bancoOrigen.trim()}`);
    }
    if (params.referenciaPago.trim()) {
      lineas.push(`Referencia: ${params.referenciaPago.trim()}`);
    }
    if (params.comprobanteSubido) {
      lineas.push(
        `Comprobante: Capture cargado en FullVentas (ver en Pedidos Web #${params.codigoPedido})`
      );
    }
  }

  if (params.fueraDeHorario) {
    lineas.push(sep);
    lineas.push(`Nota: Pedido realizado fuera de horario (atencion: ${params.fueraDeHorario}).`);
  }

  return lineas.join('\n');
}

export default function LiveStoreCatalog({
  slug,
  initialEmpresa,
  initialTasaVes,
  initialCategorias,
  initialProductos,
}: Props) {
  const [productos, setProductos] = useState<ProductoPublico[]>(() => sortProducts(initialProductos));
  const [categorias, setCategorias] = useState<{ id: string; nombre: string }[]>(initialCategorias);
  const [tasaVes, setTasaVes] = useState<number | null>(initialTasaVes);
  const [realtimeConnected, setRealtimeConnected] = useState(false);
  const [lastRealtimeUpdate, setLastRealtimeUpdate] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [busqueda, setBusqueda] = useState('');
  const [categoriaId, setCategoriaId] = useState<string>('ALL');
  const [soloDisponibles, setSoloDisponibles] = useState(false);

  // Carrito de compra + registro en FullVentas + comprobante privado
  const [carrito, setCarrito] = useState<Record<string, number>>({});
  const [drawerAbierto, setDrawerAbierto] = useState(false);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const [metodoPago, setMetodoPago] = useState<MetodoPago>('pago_movil');
  const [nombreComprador, setNombreComprador] = useState('');
  const [telefonoComprador, setTelefonoComprador] = useState('');
  const [bancoOrigen, setBancoOrigen] = useState('');
  const [referenciaPago, setReferenciaPago] = useState('');
  const [captureFile, setCaptureFile] = useState<File | null>(null);
  const [capturePreviewUrl, setCapturePreviewUrl] = useState<string | null>(null);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [formTouched, setFormTouched] = useState(false);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [pedidoConfirmado, setPedidoConfirmado] = useState<PedidoConfirmado | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Recalcular estado de horario (abierto/cerrado) cada minuto
  useEffect(() => {
    const id = setInterval(() => setNowTick(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  const horarioEstado = useMemo(
    () =>
      evaluateStoreSchedule(
        {
          horarioApertura: initialEmpresa.horario_apertura,
          horarioCierre: initialEmpresa.horario_cierre,
          diasAtencion: initialEmpresa.dias_atencion,
          zonaHoraria: initialEmpresa.zona_horaria,
        },
        new Date(nowTick)
      ),
    [initialEmpresa, nowTick]
  );

  useEffect(() => {
    return () => {
      if (capturePreviewUrl) {
        URL.revokeObjectURL(capturePreviewUrl);
      }
    };
  }, [capturePreviewUrl]);

  // Escucha en vivo los eventos de ESTA empresa específica (`empresa_slug`)
  useEffect(() => {
    const supabase = getPublicSupabaseClient();
    const cleanSlug = slug.trim().toLowerCase();

    const channel = supabase
      .channel(`web-store:${cleanSlug}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'catalogo_publico_items',
          filter: `empresa_slug=eq.${cleanSlug}`,
        },
        (payload) => {
          const eventType = payload.eventType;
          const rawNew = payload.new as Record<string, unknown> | null;
          const rawOld = payload.old as Record<string, unknown> | null;

          setLastRealtimeUpdate(
            new Date().toLocaleTimeString('es-VE', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            })
          );

          if (eventType === 'DELETE') {
            const oldId = rawOld?.producto_id ? String(rawOld.producto_id) : null;
            if (oldId) {
              setProductos((prev) => prev.filter((p) => p.producto_id !== oldId));
            }
            return;
          }

          if (!rawNew || typeof rawNew.producto_id !== 'string') return;
          const prodId = rawNew.producto_id;
          const isActivo = Boolean(rawNew.activo);
          const isAgotado = Boolean(rawNew.agotado);

          if (!isActivo) {
            setProductos((prev) => prev.filter((p) => p.producto_id !== prodId));
            return;
          }

          if (isAgotado) {
            setCarrito((prev) => {
              if (!prev[prodId]) return prev;
              const next = { ...prev };
              delete next[prodId];
              return next;
            });
          }

          const stockVal =
            rawNew.stock_disponible !== null && rawNew.stock_disponible !== undefined
              ? Number(rawNew.stock_disponible)
              : null;

          setProductos((prev) => {
            const idx = prev.findIndex((p) => p.producto_id === prodId);
            if (idx === -1) {
              const nuevo: ProductoPublico = {
                producto_id: prodId,
                categoria_id: rawNew.categoria_id ? String(rawNew.categoria_id) : null,
                categoria_nombre: rawNew.categoria_nombre ? String(rawNew.categoria_nombre) : null,
                nombre: String(rawNew.nombre || ''),
                descripcion: rawNew.descripcion ? String(rawNew.descripcion) : null,
                sku: rawNew.sku ? String(rawNew.sku) : null,
                unidad_medida: String(rawNew.unidad_medida || 'UND'),
                precio_base: Number(rawNew.precio_base ?? 0),
                imagen_url: rawNew.imagen_url ? String(rawNew.imagen_url) : null,
                stock_disponible: stockVal,
                agotado: isAgotado,
                updated_at: String(rawNew.updated_at || new Date().toISOString()),
                presentaciones: [],
              };
              return sortProducts([...prev, nuevo]);
            }

            const updated = [...prev];
            updated[idx] = {
              ...updated[idx],
              categoria_id: rawNew.categoria_id ? String(rawNew.categoria_id) : null,
              categoria_nombre: rawNew.categoria_nombre ? String(rawNew.categoria_nombre) : null,
              nombre: String(rawNew.nombre || updated[idx].nombre),
              descripcion: rawNew.descripcion ? String(rawNew.descripcion) : null,
              sku: rawNew.sku ? String(rawNew.sku) : null,
              unidad_medida: String(rawNew.unidad_medida || updated[idx].unidad_medida),
              precio_base: Number(rawNew.precio_base ?? updated[idx].precio_base),
              imagen_url:
                rawNew.imagen_url !== undefined
                  ? rawNew.imagen_url
                    ? String(rawNew.imagen_url)
                    : null
                  : updated[idx].imagen_url,
              stock_disponible: stockVal,
              agotado: isAgotado,
              updated_at: String(rawNew.updated_at || new Date().toISOString()),
            };
            return sortProducts(updated);
          });
        }
      )
      .subscribe((status) => {
        setRealtimeConnected(status === 'SUBSCRIBED');
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [slug]);

  const handleManualRefresh = async () => {
    setRefreshing(true);
    try {
      const supabase = getPublicSupabaseClient();
      const { data } = await supabase.rpc('obtener_catalogo_publico_empresa', {
        p_slug: slug,
      });
      if (data?.encontrada && Array.isArray(data.productos)) {
        setTasaVes(
          data.tasa_ves !== null && data.tasa_ves !== undefined ? Number(data.tasa_ves) : null
        );
        if (Array.isArray(data.categorias)) {
          setCategorias(data.categorias);
        }
        setProductos(
          sortProducts(
            data.productos.map((p: ProductoPublico) => ({
              ...p,
              precio_base: Number(p.precio_base ?? 0),
              imagen_url: p.imagen_url ?? null,
              stock_disponible:
                p.stock_disponible !== null && p.stock_disponible !== undefined
                  ? Number(p.stock_disponible)
                  : null,
            }))
          )
        );
      }
    } finally {
      setRefreshing(false);
    }
  };

  const ajustarCantidad = (prod: ProductoPublico, delta: number) => {
    if (prod.agotado && delta > 0) return;
    setPedidoConfirmado(null);
    setSubmitError(null);
    setCarrito((prev) => {
      const actual = prev[prod.producto_id] || 0;
      const maxStock =
        prod.stock_disponible !== null && prod.stock_disponible > 0
          ? Math.max(1, Math.floor(prod.stock_disponible))
          : 999;
      const siguiente = Math.max(0, Math.min(maxStock, actual + delta));
      const next = { ...prev };
      if (siguiente === 0) delete next[prod.producto_id];
      else next[prod.producto_id] = siguiente;
      return next;
    });
  };

  const conteoPorCategoria = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of productos) {
      if (p.categoria_id) {
        map[p.categoria_id] = (map[p.categoria_id] || 0) + 1;
      }
    }
    return map;
  }, [productos]);

  const categoriasConProductos = useMemo(() => {
    return categorias.filter((c) => (conteoPorCategoria[c.id] || 0) > 0);
  }, [categorias, conteoPorCategoria]);

  const productosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return productos.filter((p) => {
      if (soloDisponibles && p.agotado) return false;
      if (categoriaId !== 'ALL' && p.categoria_id !== categoriaId) return false;
      if (!q) return true;
      return (
        p.nombre.toLowerCase().includes(q) ||
        (p.sku && p.sku.toLowerCase().includes(q)) ||
        (p.categoria_nombre && p.categoria_nombre.toLowerCase().includes(q))
      );
    });
  }, [productos, busqueda, categoriaId, soloDisponibles]);

  const disponiblesCount = useMemo(() => productos.filter((p) => !p.agotado).length, [productos]);
  const agotadosCount = productos.length - disponiblesCount;

  const moneda = initialEmpresa.moneda_principal || 'USD';

  const itemsCarrito = useMemo(() => {
    return Object.entries(carrito)
      .map(([id, qty]) => {
        const prod = productos.find((p) => p.producto_id === id);
        return prod ? { prod, qty } : null;
      })
      .filter((x): x is { prod: ProductoPublico; qty: number } => x !== null && x.qty > 0);
  }, [carrito, productos]);

  const totalUnidadesCarrito = useMemo(
    () => itemsCarrito.reduce((acc, item) => acc + item.qty, 0),
    [itemsCarrito]
  );

  const totalMontoCarrito = useMemo(
    () => itemsCarrito.reduce((acc, item) => acc + item.prod.precio_base * item.qty, 0),
    [itemsCarrito]
  );

  const totalBsCarrito = useMemo(() => {
    if (!tasaVes || moneda === 'VES') return null;
    return totalMontoCarrito * tasaVes;
  }, [totalMontoCarrito, tasaVes, moneda]);

  const telefonoWhatsApp = initialEmpresa.whatsapp_pedidos || initialEmpresa.telefono;
  const waConsultaDirectaUrl = useMemo(
    () =>
      buildWhatsappUrl(
        telefonoWhatsApp,
        `Hola ${initialEmpresa.nombre}, estoy viendo su catalogo web y quisiera hacer una consulta.`
      ),
    [telefonoWhatsApp, initialEmpresa.nombre]
  );

  const handleSelectCapture = (file: File | null) => {
    setCaptureError(null);
    setSubmitError(null);

    if (!file) {
      if (capturePreviewUrl) URL.revokeObjectURL(capturePreviewUrl);
      setCaptureFile(null);
      setCapturePreviewUrl(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (!file.type.startsWith('image/')) {
      setCaptureError('Selecciona una imagen válida (JPG, PNG o WebP) del comprobante.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setCaptureError('El capture supera el máximo permitido de 5 MB.');
      return;
    }

    if (capturePreviewUrl) URL.revokeObjectURL(capturePreviewUrl);
    setCaptureFile(file);
    setCapturePreviewUrl(URL.createObjectURL(file));
  };

  const handleConfirmarPedido = async () => {
    if (itemsCarrito.length === 0 || submittingOrder) return;
    setFormTouched(true);

    const nombreLimpio = nombreComprador.trim();
    const referenciaLimpia = referenciaPago.trim();

    if (nombreLimpio.length < 2) {
      setSubmitError('Ingresa tu nombre completo para registrar el pedido.');
      return;
    }

    if (metodoPago !== 'efectivo' && referenciaLimpia.length < 4) {
      setSubmitError(
        `Ingresa el número de referencia de tu ${METODO_PAGO_LABELS[metodoPago]} (mínimo 4 caracteres).`
      );
      return;
    }

    setSubmitError(null);
    setSubmittingOrder(true);

    try {
      const supabase = getPublicSupabaseClient();
      const { data, error } = await supabase.rpc('crear_pedido_web_publico', {
        p_slug: slug,
        p_items: itemsCarrito.map(({ prod, qty }) => ({
          producto_id: prod.producto_id,
          cantidad: qty,
        })),
        p_metodo_pago: metodoPago,
        p_cliente_nombre: nombreComprador.trim() || null,
        p_cliente_telefono: telefonoComprador.trim() || null,
        p_banco_origen: metodoPago === 'efectivo' ? null : bancoOrigen.trim() || null,
        p_referencia_pago: metodoPago === 'efectivo' ? null : referenciaPago.trim() || null,
      });

      if (error || !data?.ok) {
        throw new Error(error?.message || 'No se pudo registrar tu pedido en este momento.');
      }

      const pedidoId = String(data.pedido_id);
      const codigoPedido = String(data.codigo_pedido);
      const uploadToken = String(data.upload_token || '');
      const totalServer = Number(data.total_moneda ?? totalMontoCarrito);
      const totalVesServer =
        data.total_ves !== null && data.total_ves !== undefined ? Number(data.total_ves) : null;
      const tasaServer =
        data.tasa_ves !== null && data.tasa_ves !== undefined ? Number(data.tasa_ves) : tasaVes;
      const monedaServer = String(data.moneda || moneda);
      const itemsServer = Array.isArray(data.items)
        ? (data.items as {
            nombre: string;
            unidad_medida: string;
            cantidad: number;
            subtotal: number;
          }[])
        : itemsCarrito.map(({ prod, qty }) => ({
            nombre: prod.nombre,
            unidad_medida: prod.unidad_medida,
            cantidad: qty,
            subtotal: prod.precio_base * qty,
          }));

      let comprobanteSubido = false;
      let avisoComprobante: string | undefined;

      if (captureFile && metodoPago !== 'efectivo' && uploadToken) {
        try {
          const dataUrl = await readFileAsDataUrl(captureFile);
          const upRes = await fetch(`${MEDIA_BASE_URL}/api/pedidos-web/comprobante`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              pedido_id: pedidoId,
              upload_token: uploadToken,
              image_base64: dataUrl,
            }),
          });
          if (!upRes.ok) {
            const errJson = (await upRes.json().catch(() => ({}))) as { error?: string };
            avisoComprobante =
              errJson.error ||
              'El pedido se guardó, pero no se pudo subir el capture. Puedes enviarlo en el chat de WhatsApp.';
          } else {
            comprobanteSubido = true;
          }
        } catch {
          avisoComprobante =
            'El pedido se guardó, pero el servidor de archivos no respondió. Puedes adjuntar el capture en WhatsApp.';
        }
      }

      const mensaje = formatWhatsappOrderMessage({
        empresaNombre: initialEmpresa.nombre,
        codigoPedido,
        clienteNombre: nombreComprador,
        items: itemsServer,
        moneda: monedaServer,
        totalMoneda: totalServer,
        totalVes: totalVesServer,
        tasaVes: tasaServer,
        metodoPago,
        bancoOrigen,
        referenciaPago,
        comprobanteSubido,
        fueraDeHorario:
          horarioEstado.configurado && !horarioEstado.abiertoAhora
            ? horarioEstado.resumenHorario
            : null,
      });

      const whatsappUrl = buildWhatsappUrl(telefonoWhatsApp, mensaje);

      setPedidoConfirmado({
        codigoPedido,
        totalMoneda: totalServer,
        totalVes: totalVesServer,
        moneda: monedaServer,
        comprobanteSubido,
        whatsappUrl,
        mensaje,
        avisoComprobante,
      });

      // Limpiar carrito y capture tras confirmar
      setCarrito({});
      setFormTouched(false);
      handleSelectCapture(null);

      // Abrir WhatsApp con el resumen limpio
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    } catch (e: unknown) {
      setSubmitError(e instanceof Error ? e.message : 'No se pudo procesar tu pedido.');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleCopiarMensaje = async (texto: string) => {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2200);
    } catch {
      // Sin acceso al portapapeles
    }
  };

  return (
    <div className="min-h-screen bg-background pb-28">
      {/* Barra superior sticky responsiva */}
      <nav className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-sm font-extrabold text-white">
              {initialEmpresa.nombre.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold text-text-primary sm:text-base">
                {initialEmpresa.nombre}
              </p>
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                    realtimeConnected ? 'text-success' : 'text-text-secondary'
                  }`}
                >
                  {realtimeConnected ? (
                    <>
                      <span className="h-2 w-2 animate-pulse rounded-full bg-success" />
                      <Wifi className="h-3 w-3" />
                      En vivo
                    </>
                  ) : (
                    <>
                      <WifiOff className="h-3 w-3" />
                      Sincronizando
                    </>
                  )}
                </span>
                {tasaVes && moneda !== 'VES' ? (
                  <span className="hidden rounded-full bg-background px-2 py-0.5 text-[11px] font-semibold text-text-secondary sm:inline">
                    1 {moneda} = {formatBs(tasaVes)} Bs.
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={refreshing}
              title="Actualizar catálogo"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-border bg-background text-text-secondary transition hover:border-primary hover:text-primary"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => setDrawerAbierto(true)}
              className="relative inline-flex cursor-pointer items-center gap-2 rounded-xl bg-primary px-3.5 py-2.5 text-xs font-semibold text-white transition hover:bg-primary-hover sm:px-4 sm:text-sm"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">
                {totalUnidadesCarrito > 0
                  ? `${totalMontoCarrito.toFixed(2)} ${moneda}`
                  : 'Mi carrito'}
              </span>
              {totalUnidadesCarrito > 0 ? (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-bold text-white">
                  {totalUnidadesCarrito}
                </span>
              ) : null}
            </button>
          </div>
        </div>
      </nav>

      {/* Contenedor principal responsive desde móvil (320px) hasta 2xl (1600px) */}
      <main className="mx-auto max-w-[1600px] px-4 pt-6 sm:px-6 lg:px-8">
        {/* Hero comercial limpio */}
        <section className="mb-6 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-7">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Catálogo oficial con stock actualizado al segundo
                </span>

                {horarioEstado.configurado ? (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                      horarioEstado.abiertoAhora
                        ? 'bg-success-soft text-success'
                        : 'bg-accent-soft text-accent'
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    {horarioEstado.abiertoAhora
                      ? `Abierto ahora · Cierra ${horarioEstado.cierre12h}`
                      : `Cerrado ahora${horarioEstado.proximaApertura ? ` · Abre ${horarioEstado.proximaApertura}` : ''}`}
                  </span>
                ) : null}
              </div>

              <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-text-primary sm:text-3xl lg:text-4xl">
                {initialEmpresa.nombre}
              </h1>
              <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-text-secondary sm:text-sm">
                {horarioEstado.configurado ? (
                  <span className="inline-flex items-center gap-1.5 font-medium text-text-primary">
                    <Clock className="h-4 w-4 shrink-0 text-secondary" />
                    Horario: {horarioEstado.resumenHorario}
                  </span>
                ) : null}
                {initialEmpresa.direccion ? (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 shrink-0 text-secondary" />
                    {initialEmpresa.direccion}
                  </span>
                ) : null}
                {initialEmpresa.telefono ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-4 w-4 shrink-0 text-secondary" />
                    {initialEmpresa.telefono}
                  </span>
                ) : null}
                {lastRealtimeUpdate ? (
                  <span className="text-xs font-medium text-success">
                    Actualizado en vivo: {lastRealtimeUpdate}
                  </span>
                ) : null}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex gap-2">
                <div className="rounded-xl border border-border bg-background px-3.5 py-2 text-center">
                  <p className="text-lg font-extrabold text-success">{disponiblesCount}</p>
                  <p className="text-[11px] font-medium text-text-secondary">Disponibles</p>
                </div>
                <div className="rounded-xl border border-border bg-background px-3.5 py-2 text-center">
                  <p className="text-lg font-extrabold text-danger">{agotadosCount}</p>
                  <p className="text-[11px] font-medium text-text-secondary">Agotados</p>
                </div>
                {tasaVes && moneda !== 'VES' ? (
                  <div className="rounded-xl border border-border bg-accent-soft px-3.5 py-2 text-center sm:hidden">
                    <p className="text-sm font-extrabold text-accent">{formatBs(tasaVes)} Bs.</p>
                    <p className="text-[11px] font-medium text-text-secondary">Tasa {moneda}</p>
                  </div>
                ) : null}
              </div>

              <a
                href={waConsultaDirectaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover"
              >
                <MessageCircle className="h-4 w-4" />
                Escribir por WhatsApp
              </a>
            </div>
          </div>

          {horarioEstado.configurado ? (
            !horarioEstado.abiertoAhora ? (
              <div className="mt-5 flex items-start gap-3 rounded-xl border border-accent/40 bg-accent-soft px-4 py-3 text-xs text-text-primary sm:text-sm">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <p className="leading-relaxed">
                  <strong className="font-bold text-accent">Fuera de horario de atención:</strong>{' '}
                  las compras realizadas fuera del horario establecido ({horarioEstado.resumenHorario})
                  serán atendidas al siguiente día hábil dentro de nuestro horario
                  {horarioEstado.proximaApertura
                    ? ` (abrimos ${horarioEstado.proximaApertura}).`
                    : '.'}
                </p>
              </div>
            ) : (
              <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-border bg-background px-4 py-2.5 text-xs text-text-secondary">
                <Clock className="h-4 w-4 shrink-0 text-primary" />
                <p className="leading-relaxed">
                  Las compras realizadas fuera de nuestro horario ({horarioEstado.resumenHorario})
                  serán atendidas al siguiente día hábil dentro del horario establecido.
                </p>
              </div>
            )
          ) : null}
        </section>

        {/* Barra de búsqueda y filtros por categoría */}
        <section className="mb-6 space-y-3">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="¿Qué producto estás buscando hoy? (ej. Harina PAN, Cloro, Detergente...)"
                className="w-full rounded-xl border border-border bg-surface py-3.5 pl-11 pr-4 text-sm text-text-primary shadow-xs outline-none transition focus:border-primary"
              />
            </div>

            <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-3.5 text-sm font-medium text-text-primary shadow-xs select-none">
              <input
                type="checkbox"
                checked={soloDisponibles}
                onChange={(e) => setSoloDisponibles(e.target.checked)}
                className="h-4 w-4 accent-primary"
              />
              Mostrar solo disponibles
            </label>
          </div>

          {categoriasConProductos.length > 0 ? (
            <div className="flex gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setCategoriaId('ALL')}
                className={`shrink-0 cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                  categoriaId === 'ALL'
                    ? 'border-primary bg-primary text-white shadow-xs'
                    : 'border-border bg-surface text-text-secondary hover:border-primary hover:text-primary'
                }`}
              >
                Todos ({productos.length})
              </button>
              {categoriasConProductos.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoriaId(cat.id)}
                  className={`shrink-0 cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                    categoriaId === cat.id
                      ? 'border-primary bg-primary text-white shadow-xs'
                      : 'border-border bg-surface text-text-secondary hover:border-primary hover:text-primary'
                  }`}
                >
                  {cat.nombre} ({conteoPorCategoria[cat.id] || 0})
                </button>
              ))}
            </div>
          ) : null}
        </section>

        {/* Catálogo responsive: 1 col (móvil), 2 (sm), 3 (md), 4 (lg/xl), 5 (2xl) */}
        {productosFiltrados.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface p-14 text-center">
            <Package className="mx-auto mb-3 h-10 w-10 text-text-secondary" />
            <h2 className="text-lg font-bold text-text-primary">No encontramos productos</h2>
            <p className="mt-1 text-sm text-text-secondary">
              Intenta con otro nombre o desactiva los filtros activos.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
            {productosFiltrados.map((prod) => {
              const precioBs = tasaVes && moneda !== 'VES' ? prod.precio_base * tasaVes : null;
              const imgSrc = resolveImageUrl(prod.imagen_url);
              const showImg = Boolean(imgSrc && !brokenImages[prod.producto_id]);
              const qtyEnCarrito = carrito[prod.producto_id] || 0;

              return (
                <article
                  key={prod.producto_id}
                  className={`group flex flex-col overflow-hidden rounded-2xl border-2 transition-all duration-300 ease-out ${
                    prod.agotado
                      ? 'border-border-strong/55 bg-surface-subtle opacity-80 shadow-[0_10px_24px_-8px_rgba(37,43,40,0.22)]'
                      : 'border-border-strong bg-surface shadow-[0_18px_40px_-8px_rgba(37,43,40,0.32),0_8px_18px_-6px_rgba(36,68,63,0.22)] hover:-translate-y-1.5 hover:border-primary hover:shadow-[0_30px_60px_-10px_rgba(37,43,40,0.42),0_14px_26px_-6px_rgba(36,68,63,0.28)]'
                  }`}
                >
                  {/* Fotografía ligera WebP del producto */}
                  <div className="relative aspect-square w-full overflow-hidden bg-background">
                    {showImg && imgSrc ? (
                      <img
                        src={imgSrc}
                        alt={prod.nombre}
                        loading="lazy"
                        decoding="async"
                        onError={() =>
                          setBrokenImages((prev) => ({ ...prev, [prod.producto_id]: true }))
                        }
                        className={`h-full w-full object-cover transition duration-300 ${
                          prod.agotado ? 'grayscale' : 'group-hover:scale-105'
                        }`}
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-text-secondary">
                        <Package className="h-10 w-10 opacity-45" />
                        <span className="text-xs font-medium opacity-70">Sin fotografía</span>
                      </div>
                    )}

                    {prod.categoria_nombre ? (
                      <span className="absolute left-3 top-3 rounded-full bg-surface/90 px-2.5 py-1 text-[11px] font-semibold text-text-primary backdrop-blur">
                        {prod.categoria_nombre}
                      </span>
                    ) : null}

                    <span
                      className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-bold shadow-xs ${
                        prod.agotado
                          ? 'bg-danger text-white'
                          : 'bg-success-soft text-success'
                      }`}
                    >
                      {prod.agotado
                        ? 'AGOTADO'
                        : prod.stock_disponible !== null
                          ? `Quedan ${prod.stock_disponible}`
                          : 'Disponible'}
                    </span>

                    {prod.agotado ? (
                      <div className="absolute inset-0 flex items-center justify-center bg-text-primary/20">
                        <span className="rounded-xl bg-danger px-4 py-1.5 text-xs font-extrabold tracking-wider text-white shadow">
                          AGOTADO
                        </span>
                      </div>
                    ) : null}
                  </div>

                  {/* Detalle comercial del producto */}
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <h2 className="line-clamp-2 text-sm font-bold leading-snug text-text-primary sm:text-base">
                        {prod.nombre}
                      </h2>
                      {prod.descripcion ? (
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-text-secondary">
                          {prod.descripcion}
                        </p>
                      ) : null}

                      <div className="mt-3 flex flex-wrap items-baseline gap-1.5">
                        <span className="text-xl font-extrabold text-primary sm:text-2xl">
                          {prod.precio_base.toFixed(2)} {moneda}
                        </span>
                        <span className="text-xs text-text-secondary">/ {prod.unidad_medida}</span>
                      </div>

                      {precioBs !== null ? (
                        <p className="mt-0.5 text-xs font-semibold text-accent">
                          ≈ {formatBs(precioBs)} Bs.
                        </p>
                      ) : null}

                      {prod.presentaciones.length > 0 ? (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {prod.presentaciones.map((pr) => {
                            const precioPres =
                              pr.precio_venta ?? prod.precio_base * pr.factor_conversion;
                            return (
                              <span
                                key={pr.id}
                                className="rounded-lg border border-border bg-background px-2 py-0.5 text-[11px] font-medium text-text-primary"
                              >
                                {pr.nombre}: {precioPres.toFixed(2)} {moneda}
                              </span>
                            );
                          })}
                        </div>
                      ) : null}
                    </div>

                    {/* Selector rápido para el pedido del comprador */}
                    <div className="mt-4 border-t border-border pt-3">
                      {prod.agotado ? (
                        <button
                          type="button"
                          disabled
                          className="w-full cursor-not-allowed rounded-xl bg-surface-subtle py-2.5 text-xs font-semibold text-text-secondary"
                        >
                          Sin existencias por ahora
                        </button>
                      ) : qtyEnCarrito === 0 ? (
                        <button
                          type="button"
                          onClick={() => ajustarCantidad(prod, 1)}
                          className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-primary-soft py-2.5 text-xs font-bold text-primary transition hover:bg-primary hover:text-white active:scale-[0.99]"
                        >
                          <Plus className="h-4 w-4" />
                          Agregar al pedido
                        </button>
                      ) : (
                        <div className="flex items-center justify-between rounded-xl border border-primary bg-primary-soft px-2 py-1.5">
                          <button
                            type="button"
                            onClick={() => ajustarCantidad(prod, -1)}
                            aria-label="Disminuir cantidad"
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-surface text-primary transition hover:bg-primary hover:text-white"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <div className="text-center">
                            <span className="block text-xs font-extrabold text-primary">
                              {qtyEnCarrito} {prod.unidad_medida}
                            </span>
                            <span className="block text-[10px] font-semibold text-text-secondary">
                              {(qtyEnCarrito * prod.precio_base).toFixed(2)} {moneda}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => ajustarCantidad(prod, 1)}
                            aria-label="Aumentar cantidad"
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-primary text-white transition hover:bg-primary-hover"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <footer className="mt-12 border-t border-border pt-6 text-center text-xs text-text-secondary">
          Catálogo en vivo impulsado por FullVentasVenezuela · Stock sincronizado en tiempo real
        </footer>
      </main>

      {/* Barra flotante inferior con total de la compra cuando hay productos en el carrito */}
      {totalUnidadesCarrito > 0 && !drawerAbierto ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 px-4 py-3 shadow-2xl backdrop-blur sm:px-6">
          <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-text-secondary">
                {totalUnidadesCarrito} {totalUnidadesCarrito === 1 ? 'producto' : 'productos'} en tu
                carrito
              </p>
              <div className="flex flex-wrap items-baseline gap-2">
                <p className="text-base font-extrabold text-primary sm:text-lg">
                  Total: {totalMontoCarrito.toFixed(2)} {moneda}
                </p>
                {totalBsCarrito !== null ? (
                  <p className="text-xs font-bold text-accent sm:text-sm">
                    ≈ {formatBs(totalBsCarrito)} Bs.
                  </p>
                ) : null}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setDrawerAbierto(true)}
              className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-primary px-4 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-primary-hover sm:px-5 sm:text-sm"
            >
              <ShoppingBag className="h-4 w-4" />
              Ver carrito y pagar
            </button>
          </div>
        </div>
      ) : null}

      {/* Drawer lateral del carrito, total, capture privado en FullVentas y WhatsApp limpio */}
      {drawerAbierto ? (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-text-primary/45 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerAbierto(false);
          }}
        >
          <div className="flex h-full w-full max-w-md flex-col bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div>
                <h2 className="text-base font-extrabold text-text-primary">Tu carrito de compra</h2>
                <p className="text-xs text-text-secondary">
                  {initialEmpresa.nombre} · {totalUnidadesCarrito}{' '}
                  {totalUnidadesCarrito === 1 ? 'artículo' : 'artículos'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerAbierto(false)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-border text-text-secondary hover:text-text-primary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {pedidoConfirmado ? (
                <div className="space-y-4 rounded-2xl border border-primary/30 bg-primary-soft p-5">
                  <div className="flex items-center gap-2 text-primary">
                    <CheckCircle2 className="h-6 w-6 shrink-0" />
                    <div>
                      <p className="text-sm font-extrabold">
                        Pedido #{pedidoConfirmado.codigoPedido} registrado
                      </p>
                      <p className="text-xs text-text-secondary">
                        {pedidoConfirmado.comprobanteSubido
                          ? 'Tu capture quedó guardado de forma privada en FullVentas para verificación del comercio.'
                          : 'El pedido ya quedó registrado en la bandeja del comercio.'}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-border bg-surface p-3 text-xs">
                    <p className="font-bold text-text-primary">
                      Total: {pedidoConfirmado.totalMoneda.toFixed(2)} {pedidoConfirmado.moneda}
                    </p>
                    {pedidoConfirmado.totalVes !== null ? (
                      <p className="font-semibold text-accent">
                        Equivalente: {formatBs(pedidoConfirmado.totalVes)} Bs.
                      </p>
                    ) : null}
                  </div>

                  {pedidoConfirmado.avisoComprobante ? (
                    <p className="rounded-xl bg-surface p-2.5 text-xs font-medium text-accent">
                      {pedidoConfirmado.avisoComprobante}
                    </p>
                  ) : null}

                  <div className="space-y-2">
                    <a
                      href={pedidoConfirmado.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-bold text-white transition hover:bg-primary-hover"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Abrir mensaje en WhatsApp
                    </a>

                    <button
                      type="button"
                      onClick={() => handleCopiarMensaje(pedidoConfirmado.mensaje)}
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-border bg-surface py-2.5 text-xs font-semibold text-text-secondary hover:border-primary hover:text-primary"
                    >
                      {copiedSummary ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-success" />
                          Resumen copiado
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copiar texto del pedido
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setPedidoConfirmado(null);
                        setDrawerAbierto(false);
                      }}
                      className="w-full cursor-pointer py-2 text-xs font-semibold text-text-secondary underline"
                    >
                      Seguir viendo el catálogo
                    </button>
                  </div>
                </div>
              ) : itemsCarrito.length === 0 ? (
                <div className="py-16 text-center">
                  <ShoppingBag className="mx-auto mb-3 h-10 w-10 text-text-secondary opacity-50" />
                  <p className="text-sm font-semibold text-text-primary">Tu carrito está vacío</p>
                  <p className="mt-1 text-xs text-text-secondary">
                    Agrega productos del catálogo para ver el total, adjuntar tu comprobante de pago
                    y enviarlo al comercio.
                  </p>
                </div>
              ) : (
                <>
                  {/* Lista de productos del carrito */}
                  <div className="space-y-3">
                    {itemsCarrito.map(({ prod, qty }) => {
                      const imgSrc = resolveImageUrl(prod.imagen_url);
                      const subUsd = qty * prod.precio_base;
                      const subBs = tasaVes && moneda !== 'VES' ? subUsd * tasaVes : null;
                      return (
                        <div
                          key={prod.producto_id}
                          className="flex items-center gap-3 rounded-xl border border-border bg-background p-3"
                        >
                          {imgSrc && !brokenImages[prod.producto_id] ? (
                            <img
                              src={imgSrc}
                              alt={prod.nombre}
                              className="h-12 w-12 shrink-0 rounded-lg border border-border bg-surface object-cover"
                            />
                          ) : (
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-text-secondary">
                              <Package className="h-5 w-5 opacity-50" />
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold text-text-primary">
                              {prod.nombre}
                            </p>
                            <p className="text-xs text-text-secondary">
                              {qty} × {prod.precio_base.toFixed(2)} {moneda} ={' '}
                              <strong className="text-primary">
                                {subUsd.toFixed(2)} {moneda}
                              </strong>
                            </p>
                            {subBs !== null ? (
                              <p className="text-[11px] font-semibold text-accent">
                                ≈ {formatBs(subBs)} Bs.
                              </p>
                            ) : null}
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => ajustarCantidad(prod, -1)}
                              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface text-text-primary hover:border-primary"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-6 text-center text-xs font-bold">{qty}</span>
                            <button
                              type="button"
                              onClick={() => ajustarCantidad(prod, 1)}
                              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-primary text-white hover:bg-primary-hover"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => ajustarCantidad(prod, -qty)}
                              className="ml-1 flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-danger hover:bg-danger-soft"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Datos del comprador, método de pago y capture privado */}
                  <div className="space-y-3 rounded-2xl border border-border bg-background p-4">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-text-secondary">
                      Datos de pago y comprobante
                    </p>

                    <div className="grid grid-cols-3 gap-1.5">
                      {(['pago_movil', 'transferencia', 'efectivo'] as MetodoPago[]).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setMetodoPago(m)}
                          className={`cursor-pointer rounded-xl border px-2 py-2 text-center text-[11px] font-bold transition ${
                            metodoPago === m
                              ? 'border-primary bg-primary text-white'
                              : 'border-border bg-surface text-text-secondary hover:border-primary hover:text-primary'
                          }`}
                        >
                          {m === 'pago_movil'
                            ? 'Pago Móvil'
                            : m === 'transferencia'
                              ? 'Transferencia'
                              : 'Efectivo'}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        required
                        value={nombreComprador}
                        onChange={(e) => {
                          setNombreComprador(e.target.value);
                          if (submitError) setSubmitError(null);
                        }}
                        placeholder="Tu nombre *"
                        className={`w-full rounded-xl border bg-surface px-3 py-2.5 text-xs text-text-primary outline-none focus:border-primary ${
                          formTouched && nombreComprador.trim().length < 2
                            ? 'border-danger'
                            : 'border-border'
                        }`}
                      />
                      <input
                        type="tel"
                        value={telefonoComprador}
                        onChange={(e) => setTelefonoComprador(e.target.value)}
                        placeholder="Tu teléfono (opcional)"
                        className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-xs text-text-primary outline-none focus:border-primary"
                      />
                    </div>

                    {metodoPago !== 'efectivo' ? (
                      <>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={bancoOrigen}
                            onChange={(e) => setBancoOrigen(e.target.value)}
                            placeholder="Banco (ej. Banesco, BDV)"
                            className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-xs text-text-primary outline-none focus:border-primary"
                          />
                          <input
                            type="text"
                            required
                            value={referenciaPago}
                            onChange={(e) => {
                              setReferenciaPago(e.target.value);
                              if (submitError) setSubmitError(null);
                            }}
                            placeholder="Nro. referencia *"
                            className={`w-full rounded-xl border bg-surface px-3 py-2.5 text-xs text-text-primary outline-none focus:border-primary ${
                              formTouched && referenciaPago.trim().length < 4
                                ? 'border-danger'
                                : 'border-border'
                            }`}
                          />
                        </div>

                        <div>
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(e) => handleSelectCapture(e.target.files?.[0] || null)}
                            className="hidden"
                          />

                          {capturePreviewUrl && captureFile ? (
                            <div className="rounded-xl border border-primary/40 bg-surface p-2.5">
                              <div className="flex items-center gap-3">
                                <img
                                  src={capturePreviewUrl}
                                  alt="Capture del comprobante de pago"
                                  className="h-16 w-16 shrink-0 rounded-lg border border-border object-cover"
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-xs font-bold text-text-primary">
                                    {captureFile.name}
                                  </p>
                                  <p className="text-[11px] text-success">
                                    Se guardará de forma privada para el comercio (
                                    {Math.max(1, Math.round(captureFile.size / 1024))} KB)
                                  </p>
                                  <div className="mt-1.5 flex gap-2">
                                    <button
                                      type="button"
                                      onClick={() => fileInputRef.current?.click()}
                                      className="cursor-pointer text-[11px] font-bold text-primary underline"
                                    >
                                      Cambiar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleSelectCapture(null)}
                                      className="cursor-pointer text-[11px] font-bold text-danger underline"
                                    >
                                      Quitar
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-secondary bg-surface px-3 py-3 text-xs font-bold text-primary transition hover:border-primary hover:bg-primary-soft"
                            >
                              <ImagePlus className="h-4 w-4" />
                              Adjuntar capture de {METODO_PAGO_LABELS[metodoPago]}
                            </button>
                          )}

                          {captureError ? (
                            <p className="mt-1.5 text-[11px] font-semibold text-danger">
                              {captureError}
                            </p>
                          ) : null}
                        </div>
                      </>
                    ) : null}
                  </div>

                  {submitError ? (
                    <div className="rounded-xl border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs font-semibold text-danger">
                      {submitError}
                    </div>
                  ) : null}
                </>
              )}
            </div>

            {/* Footer con Total de la compra y botón de confirmación */}
            {!pedidoConfirmado ? (
              <div className="border-t border-border bg-background p-5">
                <div className="mb-4 flex items-baseline justify-between">
                  <div>
                    <span className="text-sm font-bold text-text-primary">Total de la compra</span>
                    <p className="text-[11px] text-text-secondary">
                      {totalUnidadesCarrito}{' '}
                      {totalUnidadesCarrito === 1 ? 'unidad' : 'unidades'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-extrabold text-primary">
                      {totalMontoCarrito.toFixed(2)} {moneda}
                    </p>
                    {totalBsCarrito !== null ? (
                      <p className="text-xs font-bold text-accent">
                        ≈ {formatBs(totalBsCarrito)} Bs.
                      </p>
                    ) : null}
                  </div>
                </div>

                {itemsCarrito.length > 0 ? (
                  <div className="space-y-2.5">
                    {horarioEstado.configurado ? (
                      <div
                        className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-[11px] leading-relaxed ${
                          !horarioEstado.abiertoAhora
                            ? 'border-accent/40 bg-accent-soft text-text-primary'
                            : 'border-border bg-surface text-text-secondary'
                        }`}
                      >
                        <Clock
                          className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                            !horarioEstado.abiertoAhora ? 'text-accent' : 'text-primary'
                          }`}
                        />
                        <p>
                          {!horarioEstado.abiertoAhora ? (
                            <>
                              <strong className="text-accent">Compra fuera de horario:</strong> tu
                              pedido quedará registrado y será atendido al siguiente día hábil
                              dentro del horario establecido ({horarioEstado.resumenHorario}).
                            </>
                          ) : (
                            <>
                              Horario: <strong className="text-text-primary">{horarioEstado.resumenHorario}</strong>.
                              Las compras fuera de este horario se atienden al siguiente día hábil
                              dentro del horario establecido.
                            </>
                          )}
                        </p>
                      </div>
                    ) : null}

                    <button
                      type="button"
                      onClick={handleConfirmarPedido}
                      disabled={submittingOrder}
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-bold text-white transition hover:bg-primary-hover disabled:opacity-60"
                    >
                      <MessageCircle className="h-4 w-4" />
                      {submittingOrder
                        ? 'Registrando pedido y comprobante...'
                        : 'Confirmar y enviar por WhatsApp'}
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
