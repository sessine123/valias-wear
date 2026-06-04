import { Navigate } from 'react-router-dom';
import { useShop } from '../context/ShopContext';

export default function ProtectedRoute({ children }) {
  const { isAdmin, loading } = useShop();
  if (loading) return null;
  return isAdmin ? children : <Navigate to="/admin/login" replace />;
}
