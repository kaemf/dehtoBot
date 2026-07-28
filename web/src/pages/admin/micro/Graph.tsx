import { PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';

const COLORS = [
  '#0088FE', // blue
  '#00C49F', // turquoise
  '#FFBB28', // yellow
  '#FF8042', // orange
  '#A28EFF', // purple
  '#FF5E7E', // pink
  '#4CAF50', // green
  '#9E9E9E', // gray
  '#E91E63', // magenta
  '#03A9F4'  // light blue
];

export default function Graph({ data, title, ifEmptyMessage, width, height, fontSize }: 
    { data: { name: string, value: number }[], title: string, ifEmptyMessage: string, width: number, height: number, fontSize: number }) {
    return (
        <div className="gpaph-wrapper">
        <div style={{ fontSize: `${fontSize}px`, fontWeight: 'bold' }}>{title}</div>
        {data.every(item => item.value === 0) ? (
            <p style={{ textAlign: 'center', marginTop: '100px', color: '#777', fontSize: `${fontSize / 1.5}px` }}>{ifEmptyMessage}</p>
        ) : (
            <PieChart width={width} height={height}>
                <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    innerRadius={100}
                    outerRadius={120}
                    fill="#8884d8"
                    paddingAngle={5}
                    dataKey="value"
                >
                    {data.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                </Pie>
            <Tooltip />
            <Legend />
            </PieChart>
        )}
        </div>
    )
}