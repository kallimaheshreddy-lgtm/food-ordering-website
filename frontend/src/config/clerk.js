export const CLERK_PUBLISHABLE_KEY =
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || '';

export const isClerkEnabled = Boolean(CLERK_PUBLISHABLE_KEY);

export const CLERK_APP_ID = 'app_3OBmRSXsd6lHsF52gNT6I8FKB1d';

export const clerkAppearance = {
  variables: {
    colorPrimary: '#EA580C',
    colorText: '#141414',
    colorTextSecondary: '#525252',
    colorBackground: '#FFFFFF',
    colorInputBackground: '#FFFFFF',
    colorInputText: '#141414',
    borderRadius: '0.85rem',
    fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
  },
  elements: {
    card: 'shadow-elevated border border-neutral-200 rounded-3xl',
    headerTitle: 'font-display font-extrabold text-obsidian-950',
    formButtonPrimary:
      'bg-brand-600 hover:bg-brand-700 text-white rounded-full font-semibold shadow-sm transition-all',
    footerActionLink: 'text-brand-600 hover:text-brand-700 font-bold',
    formFieldInput:
      'rounded-xl border border-neutral-200 focus:border-brand-500 focus:ring-4 focus:ring-brand-100',
  },
};
