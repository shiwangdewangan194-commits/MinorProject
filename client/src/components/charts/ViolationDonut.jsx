import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

const PALETTE = ['#1B2A41', '#F4B41A', '#0284C7', '#059669', '#7C3AED', '#E11D48'];

export function ViolationDonut({ data = [] }) {
  const total = data.reduce((sum, item) => sum + (Number(item.count) || 0), 0);

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const item = payload[0].payload;
      const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
      return (
        <div className="bg-white p-2.5 border border-slate-200 rounded-xl shadow-lg text-xs space-y-0.5">
          <p className="font-semibold text-navy-900">{item.name}</p>
          <p className="text-slate-600 font-medium">
            {item.count} violations ({pct}%)
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="relative h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="46%"
            innerRadius={55}
            outerRadius={80}
            paddingAngle={3}
            dataKey="count"
          >
            {data.map((_, index) => (
              <Cell key={`cell-${index}`} fill={PALETTE[index % PALETTE.length]} />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend
            verticalAlign="bottom"
            iconType="circle"
            wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }}
          />
        </PieChart>
      </ResponsiveContainer>

      {/* Center Label */}
      <div className="absolute top-[46%] left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
        <span className="block text-2xl font-bold text-navy-900 leading-none">{total}</span>
        <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Total</span>
      </div>
    </div>
  );
}
