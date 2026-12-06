import { scoreTone } from '../api';
import { useCountUp } from '../hooks';

const RADIUS = 64;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * Ring gauge that fills while the number counts up. It is decorative
 * (aria-hidden): the score is announced through the page heading instead,
 * so a screen reader never hears the counting.
 */
export function ScoreRing({ score, grade }: { score: number; grade: string }) {
  const value = useCountUp(score);
  const tone = scoreTone(score);
  return (
    <div className={`ring tone-${tone}`} aria-hidden="true">
      <svg viewBox="0 0 160 160">
        <circle className="ring-track" cx="80" cy="80" r={RADIUS} />
        <circle
          className="ring-arc"
          cx="80"
          cy="80"
          r={RADIUS}
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - value / 100)}
          transform="rotate(-90 80 80)"
        />
      </svg>
      <div className="ring-center">
        <span className="ring-num">{Math.round(value)}</span>
        <span className="ring-grade">{grade}</span>
      </div>
    </div>
  );
}
