import { Star } from 'lucide-react';

export default function RatingStars({ rating = 0, count, size = 14 }) {
  const value = Number(rating) || 0;
  return (
    <div className="inline-flex items-center gap-1">
      <div className="inline-flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={size}
            className={
              star <= Math.round(value)
                ? 'fill-brand-500 text-brand-500'
                : 'fill-neutral-100 text-neutral-300'
            }
          />
        ))}
      </div>
      <span className="text-xs font-bold text-obsidian-900">{value.toFixed(1)}</span>
      {count !== undefined && count !== null && (
        <span className="text-xs text-neutral-500">({count})</span>
      )}
    </div>
  );
}
