import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ClerkProvider } from '@clerk/react';
import {
  CLERK_PUBLISHABLE_KEY,
  isClerkEnabled,
  clerkAppearance,
} from './config/clerk';
import App from './App.jsx';
import './styles/index.css';

const rootElement = document.getElementById('root');

createRoot(rootElement).render(
  <StrictMode>
    {isClerkEnabled ? (
      <ClerkProvider
        publishableKey={CLERK_PUBLISHABLE_KEY}
        appearance={clerkAppearance}
        afterSignOutUrl="/"
        signInUrl="/login"
        signUpUrl="/register"
      >
        <App />
      </ClerkProvider>
    ) : (
      <App />
    )}
  </StrictMode>
);
