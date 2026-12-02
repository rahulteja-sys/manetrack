import { useState } from 'react';
import { ChartNoAxesCombined } from 'lucide-react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatDate, history, severity, weekFor } from './model';
import type { CheckIn, Journey } from './model';

const metrics = [
  { key: 'shedding', title: 'Hair shedding', name: 'Shedding severity', color: '#225396' },
  { key: 'discomfort', title: 'Scalp discomfort', name: 'Discomfort severity', color: '#005995' },
  { key: 'days', title: 'Routine consistency', name: 'Days followed', color: '#21634b' },
] as const;

export default function ChartPanel({ journey }: { journey: Journey }) {
  const [metric, setMetric] = useState<(typeof metrics)[number]>(metrics[0]);
  const weeks = new Map<number, CheckIn>();
  for (const entry of history(journey)) {
    const week = weekFor(journey.start, entry.date);
    if (!weeks.has(week)) weeks.set(week, entry);
  }
  const recordedWeeks = [...weeks.keys()].sort((left, right) => left - right);
  const points = recordedWeeks.flatMap((week, index) => {
    const point = { week, value: weeks.get(week)![metric.key] };
    const previous = recordedWeeks[index - 1];
    // A single empty point breaks the line across any number of unrecorded weeks.
    return index > 0 && week - previous > 1 ? [{ week: previous + 1, value: null }, point] : [point];
  });
  const firstWeek = recordedWeeks[0];
  const lastWeek = recordedWeeks.at(-1) ?? firstWeek;
  const singleWeek = firstWeek === lastWeek;
  const isDays = metric.key === 'days';
  const lastValue = weeks.get(lastWeek)?.[metric.key];
  const displayValue = (value: number) => isDays ? `${value} of 7 days` : severity[value];

  return <section className="card chart-panel" aria-labelledby="chart-title">
    <div className="chart-heading">
      <div><h2 id="chart-title">Weekly trends</h2><p>Latest check-in from each recorded week.</p></div>
      {lastValue !== undefined && <div className="chart-latest"><span>Latest · Week {lastWeek}</span><strong>{displayValue(lastValue)}</strong></div>}
    </div>
    <div className="metric-controls" role="group" aria-label="Chart metric">
      {metrics.map(item => <button type="button" key={item.key} aria-pressed={metric.key === item.key} onClick={() => setMetric(item)}>{item.title}</button>)}
    </div>
    {points.length ? <div className="chart-area" role="region" aria-label={metric.title + ' weekly chart'}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 15, right: 13, bottom: 7, left: 0 }}>
          <CartesianGrid stroke="#dce7f4" vertical={false} />
          <XAxis dataKey="week" type="number" domain={singleWeek ? [firstWeek - 1, lastWeek + 1] : [firstWeek, lastWeek]}
            ticks={recordedWeeks} tickFormatter={value => 'Week ' + value} interval="preserveStartEnd" minTickGap={16}
            tick={{ fill: '#415773', fontSize: 12 }} tickMargin={10} tickLine={false} axisLine={false} padding={{ left: 16, right: 16 }} />
          <YAxis domain={[0, isDays ? 7 : 4]} ticks={isDays ? [0, 2, 4, 6, 7] : [0, 1, 2, 3, 4]}
            tickFormatter={value => isDays ? String(value) : severity[Number(value)]}
            tick={{ fill: '#415773', fontSize: 13 }} tickLine={false} axisLine={false} tickMargin={9} width={isDays ? 29 : 85} />
          <Tooltip wrapperStyle={{ outline: 'none' }} contentStyle={{ borderColor: '#d0def1', borderRadius: 10, boxShadow: '0 5px 18px #14346118' }}
            labelFormatter={value => {
              const entry = weeks.get(Number(value));
              return entry ? `Week ${value} · ${formatDate(entry.date, true)}` : `Week ${value}`;
            }}
            formatter={value => [displayValue(Number(value)), metric.name]} />
          <Line type="linear" dataKey="value" stroke={metric.color} strokeWidth={3} connectNulls={false}
            dot={{ r: 4.5, fill: '#fff', strokeWidth: 2.5 }} activeDot={{ r: 7 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div> : <div className="chart-empty"><ChartNoAxesCombined size={27} /><strong>Your trends will appear here</strong><span>Complete a check-in to add your first data point.</span></div>}
    <p className="quiet chart-caption">{isDays ? 'The scale shows days you reported following the routine.' : 'Severity reflects how you described your symptoms.'}</p>
  </section>;
}
