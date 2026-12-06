import { Link } from 'react-router-dom';

interface Point {
  id: string;
  createdAt: string;
  score: number;
}

/** Score over time for one URL. Each dot links to that scan. */
export function Sparkline({ points, currentId }: { points: Point[]; currentId: string }) {
  if (points.length < 2) return <p className="muted small">Scan this address again later to see the trend.</p>;
  const w = 240;
  const h = 64;
  const pad = 6;
  const x = (i: number) => pad + (i * (w - pad * 2)) / (points.length - 1);
  const y = (s: number) => h - pad - (s / 100) * (h - pad * 2);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.score).toFixed(1)}`).join(' ');
  const first = points[0].score;
  const last = points[points.length - 1].score;
  return (
    <figure className="spark">
      <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h} role="img" aria-label={`Score went from ${first} to ${last} over ${points.length} scans`}>
        <line x1={pad} x2={w - pad} y1={y(90)} y2={y(90)} className="spark-target" />
        <path d={d} className="spark-line" />
        {points.map((p, i) => (
          <Link key={p.id} to={`/scans/${p.id}`} aria-label={`Scan from ${new Date(p.createdAt).toLocaleString()}: ${p.score}`}>
            <circle cx={x(i)} cy={y(p.score)} r={p.id === currentId ? 5 : 3.5} className={p.id === currentId ? 'spark-dot current' : 'spark-dot'} />
          </Link>
        ))}
      </svg>
      <figcaption className="small muted">
        {points.length} scans · dashed line marks 90
      </figcaption>
    </figure>
  );
}
