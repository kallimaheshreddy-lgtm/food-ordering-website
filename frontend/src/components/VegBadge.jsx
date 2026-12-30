export default function VegBadge({ isVeg, showLabel = true, size = 'sm' }) {
  const veg = Boolean(isVeg);
  const boxSize = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';
  const dotSize = size === 'sm' ? 'h-2 w-2' : 'h-2.5 w-2.5';

  return (
    <span className="inline-flex items-center gap-1.5" title={veg ? 'Vegetarian' : 'Non-Vegetarian'}>
      <span
        className={`inline-flex ${boxSize} items-center justify-center rounded-[4px] border-[1.5px] bg-white ${
          veg ? 'border-emerald-600' : 'border-red-600'
        }`}
      >
        <span className={`${dotSize} rounded-full ${veg ? 'bg-emerald-600' : 'bg-red-600'}`} />
      </span>
      {showLabel && (
        <span
          className={`text-[11px] font-semibold uppercase tracking-wide ${
            veg ? 'text-emerald-700' : 'text-red-700'
          }`}
        >
          {veg ? 'Veg' : 'Non-Veg'}
        </span>
      )}
    </span>
  );
}
