/** Dependency-free charts (div/SVG) so the app needs no chart library. */

export interface Datum {
  label: string;
  value: number;
  color?: string;
}

export function BarChart({ data, height = 190 }: { data: Datum[]; height?: number }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const plot = height - 44;
  return (
    <div className="flex items-end gap-1.5 sm:gap-2" style={{ height }} role="img" aria-label="Bar chart">
      {data.map((d, i) => (
        <div key={`${d.label}-${i}`} className="flex min-w-0 flex-1 flex-col items-center justify-end">
          <span className="mb-1 text-[11px] font-medium text-slate-600">{d.value > 0 ? d.value : ''}</span>
          <div
            className="w-full rounded-t-md bg-gradient-to-t from-blue-600 to-violet-500"
            style={{ height: Math.max(d.value > 0 ? 4 : 2, Math.round((d.value / max) * plot)), opacity: d.value > 0 ? 1 : 0.25 }}
            title={`${d.label}: ${d.value}`}
          />
          <span className="mt-1.5 hidden w-full truncate text-center text-[10px] text-slate-400 sm:block">
            {i % 2 === 0 ? d.label : ''}
          </span>
        </div>
      ))}
    </div>
  );
}

export function DonutChart({
  data,
  size = 150,
  centerLabel,
}: {
  data: Datum[];
  size?: number;
  centerLabel?: string;
}) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const r = 58;
  const circumference = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox="0 0 160 160" width={size} height={size} className="-rotate-90" role="img" aria-label="Donut chart">
          <circle cx="80" cy="80" r={r} fill="none" stroke="#f1f5f9" strokeWidth="22" />
          {total > 0 &&
            data
              .filter((d) => d.value > 0)
              .map((d) => {
                const len = (d.value / total) * circumference;
                const el = (
                  <circle
                    key={d.label}
                    cx="80"
                    cy="80"
                    r={r}
                    fill="none"
                    stroke={d.color ?? '#6366f1'}
                    strokeWidth="22"
                    strokeDasharray={`${len} ${circumference - len}`}
                    strokeDashoffset={-offset}
                  />
                );
                offset += len;
                return el;
              })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold text-slate-900">{total}</span>
          {centerLabel && <span className="text-xs text-slate-500">{centerLabel}</span>}
        </div>
      </div>
      <ul className="w-full space-y-1.5 text-sm">
        {data.map((d) => (
          <li key={d.label} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-slate-600">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.color ?? '#6366f1' }} />
              {d.label}
            </span>
            <span className="font-medium text-slate-800">
              {d.value}
              <span className="ml-1 text-xs font-normal text-slate-400">
                {total > 0 ? `${Math.round((d.value / total) * 100)}%` : '0%'}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function HorizontalBars({ data }: { data: Datum[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <ul className="space-y-3">
      {data.map((d) => (
        <li key={d.label}>
          <div className="mb-1 flex justify-between text-sm">
            <span className="text-slate-600">{d.label}</span>
            <span className="font-medium text-slate-800">
              {d.value}
              <span className="ml-1 text-xs font-normal text-slate-400">
                {total > 0 ? `${Math.round((d.value / total) * 100)}%` : '0%'}
              </span>
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full"
              style={{ width: `${(d.value / max) * 100}%`, background: d.color ?? '#6366f1' }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
