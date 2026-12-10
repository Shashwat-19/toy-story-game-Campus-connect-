import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CHARACTERS, type CharacterId } from '../data/characters';

/** Recharts bar chart of cards per character. Lazy-loaded: admin only. */
export default function AdminChart({ perCharacter }: { perCharacter: Record<CharacterId, number> }) {
  const data = CHARACTERS.map((c) => ({ name: c.name, count: perCharacter[c.id] ?? 0, colour: c.accent }));
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 40, left: 0 }}>
        <XAxis dataKey="name" angle={-30} textAnchor="end" interval={0} tick={{ fill: '#5b3a29', fontSize: 12 }} />
        <YAxis allowDecimals={false} tick={{ fill: '#5b3a29', fontSize: 12 }} />
        <Tooltip cursor={{ fill: 'rgba(91,58,41,0.06)' }} />
        <Bar dataKey="count" radius={[8, 8, 0, 0]} stroke="#5b3a29" strokeWidth={2}>
          {data.map((d) => (
            <Cell key={d.name} fill={d.colour} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
