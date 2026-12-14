export type StoreScheduleStatus = {
  configurado: boolean;
  abiertoAhora: boolean;
  etiquetaDias: string;
  apertura12h: string;
  cierre12h: string;
  resumenHorario: string;
  proximaApertura: string | null;
};

const DAY_SHORT: Record<number, string> = {
  0: 'Dom',
  1: 'Lun',
  2: 'Mar',
  3: 'Mié',
  4: 'Jue',
  5: 'Vie',
  6: 'Sáb',
};

const DAY_FULL: Record<number, string> = {
  0: 'domingo',
  1: 'lunes',
  2: 'martes',
  3: 'miércoles',
  4: 'jueves',
  5: 'viernes',
  6: 'sábado',
};

const WEEKDAY_EN_TO_NUM: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function parseMinutes(hhmm: string): number | null {
  const m = hhmm.trim().match(/^(\d{1,2}):(\d{2})/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

export function formatHour12(hhmm: string): string {
  const m = hhmm.trim().match(/^(\d{1,2}):(\d{2})/);
  if (!m) return hhmm;
  const h24 = Number(m[1]);
  const min = m[2];
  const period = h24 >= 12 ? 'p. m.' : 'a. m.';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${min} ${period}`;
}

function formatDaysLabel(dias: number[]): string {
  const uniq = Array.from(new Set(dias.filter((d) => d >= 0 && d <= 6))).sort((a, b) => a - b);
  if (uniq.length === 0) return 'Todos los días';
  if (uniq.length === 7) return 'Todos los días';
  if (uniq.join(',') === '1,2,3,4,5') return 'Lun a Vie';
  if (uniq.join(',') === '1,2,3,4,5,6') return 'Lun a Sáb';

  // Orden natural Lun..Dom
  const ordered = [1, 2, 3, 4, 5, 6, 0].filter((d) => uniq.includes(d));
  return ordered.map((d) => DAY_SHORT[d]).join(', ');
}

function getNowInTimeZone(timeZone: string, now: Date): { day: number; minutes: number } {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(now);

    const wd = parts.find((p) => p.type === 'weekday')?.value || 'Mon';
    const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? now.getHours());
    const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? now.getMinutes());
    return {
      day: WEEKDAY_EN_TO_NUM[wd] ?? now.getDay(),
      minutes: hour * 60 + minute,
    };
  } catch {
    return {
      day: now.getDay(),
      minutes: now.getHours() * 60 + now.getMinutes(),
    };
  }
}

export function evaluateStoreSchedule(
  params: {
    horarioApertura?: string | null;
    horarioCierre?: string | null;
    diasAtencion?: number[] | null;
    zonaHoraria?: string | null;
  },
  now: Date = new Date()
): StoreScheduleStatus {
  const openRaw = params.horarioApertura?.trim();
  const closeRaw = params.horarioCierre?.trim();
  if (!openRaw || !closeRaw) {
    return {
      configurado: false,
      abiertoAhora: true,
      etiquetaDias: '',
      apertura12h: '',
      cierre12h: '',
      resumenHorario: '',
      proximaApertura: null,
    };
  }

  const openMin = parseMinutes(openRaw);
  const closeMin = parseMinutes(closeRaw);
  if (openMin === null || closeMin === null || openMin === closeMin) {
    return {
      configurado: false,
      abiertoAhora: true,
      etiquetaDias: '',
      apertura12h: '',
      cierre12h: '',
      resumenHorario: '',
      proximaApertura: null,
    };
  }

  const dias =
    Array.isArray(params.diasAtencion) && params.diasAtencion.length > 0
      ? params.diasAtencion
      : [1, 2, 3, 4, 5, 6];
  const tz = params.zonaHoraria || 'America/Caracas';
  const { day: today, minutes: nowMin } = getNowInTimeZone(tz, now);
  const yesterday = (today + 6) % 7;

  const apertura12h = formatHour12(openRaw);
  const cierre12h = formatHour12(closeRaw);
  const etiquetaDias = formatDaysLabel(dias);
  const resumenHorario = `${etiquetaDias} · ${apertura12h} – ${cierre12h}`;

  const crossesMidnight = closeMin < openMin;
  let abiertoAhora = false;

  if (!crossesMidnight) {
    abiertoAhora = dias.includes(today) && nowMin >= openMin && nowMin < closeMin;
  } else {
    // Ej. 18:00 a 02:00: abierto hoy desde 18:00 o madrugada continuando desde ayer
    abiertoAhora =
      (dias.includes(today) && nowMin >= openMin) ||
      (dias.includes(yesterday) && nowMin < closeMin);
  }

  if (abiertoAhora) {
    return {
      configurado: true,
      abiertoAhora: true,
      etiquetaDias,
      apertura12h,
      cierre12h,
      resumenHorario,
      proximaApertura: null,
    };
  }

  // Calcular texto legible de próxima apertura
  let proximaApertura: string | null = null;
  if (dias.includes(today) && nowMin < openMin) {
    proximaApertura = `hoy a las ${apertura12h}`;
  } else {
    for (let offset = 1; offset <= 7; offset++) {
      const candidate = (today + offset) % 7;
      if (dias.includes(candidate)) {
        proximaApertura =
          offset === 1
            ? `mañana a las ${apertura12h}`
            : `el ${DAY_FULL[candidate]} a las ${apertura12h}`;
        break;
      }
    }
  }

  return {
    configurado: true,
    abiertoAhora: false,
    etiquetaDias,
    apertura12h,
    cierre12h,
    resumenHorario,
    proximaApertura,
  };
}
