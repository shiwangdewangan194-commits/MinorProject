import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

export function PaidPie({ data = [] }) {
  // data: [{ name: 'Paid', count: 5 }, { name: 'Unpaid', count: 2 }]
  const COLORS = {
    Paid: '#059669',
    Unpaid: '#E11D48',
  };

  const total = data.reduce((sum, item) => sum + (Number(item.count) || 0), 0);

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const item = payload[0].payload;
      const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
      return (
        <div className="bg-white p-2.5 border border-slate-200 rounded-xl shadow-lg text-xs space-y-0.5">
          <p className="font-semibold" style={{ color: COLORS[item.name] }}>
            {item.name} Challans
          </p>
          <p className="text-slate-600">
            {item.count} items ({pct}%)
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="46%"
            outerRadius={75}
            dataKey="count"
            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
            labelLine={false}
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[entry.name] || '#94A3B8'} />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend
            verticalAlign="bottom"
            iconType="circle"
            wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
