export const HERO_IMAGES = {
  main: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1400&q=85',
  kitchen: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1200&q=80',
  chef: 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&w=1000&q=80',
  feast: 'https://images.unsplash.com/photo-1543353071-873f17a7a088?auto=format&fit=crop&w=1200&q=80',
};

export const FALLBACK_FOOD_IMAGE =
  'data:image/svg+xml;charset=UTF-8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
      <rect width="800" height="600" fill="#FFF7ED"/>
      <circle cx="400" cy="270" r="110" fill="#FFEDD5" stroke="#EA580C" stroke-width="6"/>
      <circle cx="400" cy="270" r="76" fill="none" stroke="#F97316" stroke-width="3" stroke-dasharray="10 8"/>
      <text x="400" y="280" text-anchor="middle" font-family="Georgia, serif" font-size="30" font-weight="bold" fill="#9A3412">FOODIE HUB</text>
      <text x="400" y="430" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" fill="#78716C">Freshly Crafted Dish</text>
    </svg>`
  );

export function handleImgError(e) {
  if (e.currentTarget.dataset.fallbackApplied) return;
  e.currentTarget.dataset.fallbackApplied = '1';
  e.currentTarget.src = FALLBACK_FOOD_IMAGE;
}
