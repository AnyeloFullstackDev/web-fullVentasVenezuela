export type PresentacionPublica = {
  id: string;
  nombre: string;
  factor_conversion: number;
  precio_venta: number | null;
};

export type ProductoPublico = {
  producto_id: string;
  categoria_id: string | null;
  categoria_nombre: string | null;
  nombre: string;
  descripcion: string | null;
  sku: string | null;
  unidad_medida: string;
  precio_base: number;
  imagen_url: string | null;
  stock_disponible: number | null;
  agotado: boolean;
  updated_at: string;
  presentaciones: PresentacionPublica[];
};

export type EmpresaPublicaInfo = {
  id: string;
  slug: string;
  nombre: string;
  telefono: string | null;
  direccion: string | null;
  moneda_principal: string;
  mostrar_stock_publico: boolean;
  whatsapp_pedidos: string | null;
  horario_apertura?: string | null;
  horario_cierre?: string | null;
  dias_atencion?: number[] | null;
  zona_horaria?: string | null;
};

export type TiendaPublicaData = {
  encontrada: boolean;
  empresa?: EmpresaPublicaInfo;
  tasa_ves?: number | null;
  categorias?: { id: string; nombre: string }[];
  productos?: ProductoPublico[];
};
