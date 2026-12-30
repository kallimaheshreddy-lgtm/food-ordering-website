import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from './LoadingSpinner';

export default function AdminRoute({ children }) {
  const { isAdminAuthenticated, loading } = useAuth();
  if (loading) return <LoadingSpinner fullScreen label="Verifying admin access..." />;
  if (!isAdminAuthenticated) return <Navigate to="/admin/login" replace />;
  return children;
}
