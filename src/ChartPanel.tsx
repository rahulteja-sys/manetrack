import { useState } from 'react';
import { ChartNoAxesCombined } from 'lucide-react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { history, severity, weekFor } from './model';
import type { CheckIn, Journey } from './model';

const metrics = [
  { key: 'shedding', title: 'Hair shedding', name: 'Shedding severity', color: '#315d9d' },
  { key: 'discomfort', title: 'Scalp discomfort', name: 'Discomfort severity', color: '#6941a5' },
  { key: 'days', title: 'Routine consistency', name: 'Days followed', color: '#13756c' },
] as const;

export default function ChartPanel({ journey }: { journey: Journey }) {
  const [metric, setMetric] = useState<(typeof metrics)[number]>(metrics[0]);
  const entries = history(journey);
  const weeks = new Map<number, CheckIn>();
  for (const entry of entries) {
    const week = weekFor(journey.start, entry.date);
    if (!weeks.has(week)) weeks.set(week, entry);
  }
  const points = [...weeks].sort(([left], [right]) => left - right).map(([week, entry]) => ({ ...entry, week }));
  const isDays = metric.key === 'days';
  return <section className="card chart-panel" aria-labelledby="chart-title">
    <h2 id="chart-title">Weekly trends</h2>
    <p>Each point shows the latest check-in from that week.</p>
    <div className="metric-controls" role="group" aria-label="Chart metric">
      {metrics.map(item => <button type="button" key={item.key} aria-pressed={metric.key === item.key} onClick={() => setMetric(item)}>{item.title}</button>)}
    </div>
    {points.length ? <div className="chart-area" role="region" aria-label={metric.title + ' weekly chart'}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 12, right: 15, bottom: 4, left: 0 }}>
          <CartesianGrid stroke="#e4eaf4" vertical={false} />
          <XAxis dataKey="week" type="number" domain={[points[0].week, Math.max(points[0].week + 1, points.at(-1)!.week)]} ticks={points.map(point => point.week)} tickFormatter={value => 'W' + value} tick={{ fill: '#4e6079', fontSize: 12 }} tickLine={false} axisLine={false} padding={{ left: 12, right: 12 }} />
          <YAxis domain={[0, isDays ? 7 : 4]} ticks={isDays ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 1, 2, 3, 4]}
            tickFormatter={value => isDays ? String(value) : severity[Number(value)]}
            tick={{ fill: '#4e6079', fontSize: 12 }} tickLine={false} axisLine={false} width={isDays ? 29 : 68} />
          <Tooltip labelFormatter={value => 'Week ' + value}
            formatter={value => [isDays ? `${String(value)} of 7 days` : severity[Number(value)], metric.name]} />
          <Line type="linear" dataKey={metric.key} stroke={metric.color} strokeWidth={3}
            dot={{ r: 4, fill: '#fff', strokeWidth: 2.5 }} activeDot={{ r: 6 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div> : <div className="chart-empty"><ChartNoAxesCombined size={27} /><strong>Your trends will appear here</strong><span>Complete a check-in to add your first data point.</span></div>}
    <p className="quiet chart-caption">{isDays ? 'Consistency shows how often you followed the routine.' : 'Severity reflects how you described your symptoms.'}</p>
  </section>;
}
