import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export default function PriceChart({ data, type = 'line', dataKey = 'price', secondaryKey }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex h-72 items-center justify-center rounded-3xl border border-dashed border-emerald-200 bg-emerald-50/50">
        <p className="text-sm text-emerald-900/70">No chart data available for this selection.</p>
      </div>
    );
  }

  const formattedData = data.map((item) => ({
    ...item,
    dateLabel: new Date(item.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
    [dataKey]: Number(item[dataKey]),
    ...(secondaryKey ? { [secondaryKey]: Number(item[secondaryKey]) } : {}),
  }));

  const tooltipFormatter = (value, name) => [`₹${Number(value).toFixed(2)}`, name === dataKey ? 'Price' : 'Forecast'];

  if (type === 'area') {
    return (
      <ResponsiveContainer width="100%" height={320}>
        <AreaChart data={formattedData}>
          <defs>
            <linearGradient id="chartPrimary" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#16a34a" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#16a34a" stopOpacity={0.03} />
            </linearGradient>
            {secondaryKey && (
              <linearGradient id="chartSecondary" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#eab308" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#eab308" stopOpacity={0.02} />
              </linearGradient>
            )}
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#d1fae5" />
          <XAxis dataKey="dateLabel" tick={{ fontSize: 12 }} />
          <YAxis tickFormatter={(value) => `₹${value}`} tick={{ fontSize: 12 }} />
          <Tooltip formatter={tooltipFormatter} />
          <Legend />
          <Area type="monotone" dataKey={dataKey} stroke="#15803d" fill="url(#chartPrimary)" strokeWidth={2.5} />
          {secondaryKey && (
            <Area type="monotone" dataKey={secondaryKey} stroke="#ca8a04" fill="url(#chartSecondary)" strokeWidth={2} />
          )}
        </AreaChart>
      </ResponsiveContainer>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={320}>
      <LineChart data={formattedData}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#d1fae5" />
        <XAxis dataKey="dateLabel" tick={{ fontSize: 12 }} />
        <YAxis tickFormatter={(value) => `₹${value}`} tick={{ fontSize: 12 }} />
        <Tooltip formatter={tooltipFormatter} />
        <Legend />
        <Line type="monotone" dataKey={dataKey} stroke="#15803d" strokeWidth={3} dot={{ r: 3 }} activeDot={{ r: 5 }} />
        {secondaryKey && <Line type="monotone" dataKey={secondaryKey} stroke="#ca8a04" strokeWidth={2.5} dot={{ r: 2 }} />}
      </LineChart>
    </ResponsiveContainer>
  );
}
