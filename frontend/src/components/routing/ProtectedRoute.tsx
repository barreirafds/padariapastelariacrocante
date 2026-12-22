import { Navigate, Outlet } from "react-router-dom";
import type { Role } from "@/types";
import { useAuth } from "@/contexts/AuthContext";
import { FullScreenLoader } from "@/components/ui/Skeleton";
import { ForbiddenPage } from "@/pages/ForbiddenPage";

export function ProtectedRoute({ roles }: { roles?: Role[] }) {
  const { user, loading, bootMessage } = useAuth();
  if (loading) return <FullScreenLoader message={bootMessage} />;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <ForbiddenPage />;
  return <Outlet />;
}
