import { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import { wishlistService } from '../services/wishlistService';
import { useWishlist } from '../context/WishlistContext';
import FoodCard from '../components/FoodCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function WishlistPage() {
  const { wishlistIds } = useWishlist();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    wishlistService
      .list()
      .then(setItems)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [wishlistIds.length]);

  return (
    <div className="min-h-[80vh] bg-neutral-50/50 py-10">
      <div className="section-container">
        <div className="mb-8">
          <span className="eyebrow">Saved Favorites</span>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-obsidian-950 sm:text-4xl">
            My Wishlist
          </h1>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading your saved dishes..." />
        ) : !items.length ? (
          <EmptyState
            icon={Heart}
            title="Your Wishlist is Empty"
            description="Tap the heart icon on any dish to save it here for quick reordering later."
            actionLabel="Discover Dishes"
            actionTo="/menu"
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((food) => (
              <FoodCard key={food.id} food={food} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
