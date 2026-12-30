import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <p className="font-display text-8xl font-extrabold text-brand-600">404</p>
      <h1 className="mt-3 font-display text-3xl font-bold text-obsidian-950">
        Looks Like That Plate Is Empty
      </h1>
      <p className="mt-2 max-w-md text-sm text-neutral-600">
        The page you are looking for doesn't exist or has been moved. Let's get you back to our menu.
      </p>
      <div className="mt-6 flex gap-3">
        <Link to="/" className="btn-primary">
          Back Home
        </Link>
        <Link to="/menu" className="btn-outline">
          Browse Menu
        </Link>
      </div>
    </div>
  );
}
