import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ConnectionBanner } from "@/components/ui/ConnectionBanner";
import { Toaster } from "@/components/ui/Toaster";
import { ProtectedRoute } from "@/components/routing/ProtectedRoute";
import { AuthProvider } from "@/contexts/AuthContext";
import { ConfirmProvider } from "@/contexts/ConfirmContext";
import { ConnectionProvider } from "@/contexts/ConnectionContext";
import { PrintProvider } from "@/contexts/PrintContext";
import { SettingsProvider } from "@/contexts/SettingsContext";
import { ToastProvider } from "@/contexts/ToastContext";
import { AppLayout } from "@/layouts/AppLayout";
import { AccountPage } from "@/pages/AccountPage";
import { CustomerProfilePage } from "@/pages/CustomerProfilePage";
import { CustomersPage } from "@/pages/CustomersPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { LoginPage } from "@/pages/LoginPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { OrderDetailPage } from "@/pages/OrderDetailPage";
import { OrderFormPage } from "@/pages/OrderFormPage";
import { OrdersPage } from "@/pages/OrdersPage";
import { ProductionPage } from "@/pages/ProductionPage";
import { ProductsPage } from "@/pages/ProductsPage";
import { ReportsPage } from "@/pages/ReportsPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { UsersPage } from "@/pages/UsersPage";

export default function App() {
  return (
    <BrowserRouter>
      <ConnectionProvider>
        <ToastProvider>
          <AuthProvider>
            <SettingsProvider>
              <ConfirmProvider>
                <PrintProvider>
                  <ConnectionBanner />
                  <Toaster />
                  <Routes>
                    <Route path="/login" element={<LoginPage />} />
                    <Route element={<ProtectedRoute />}>
                      <Route element={<AppLayout />}>
                        <Route index element={<DashboardPage />} />
                        <Route path="encomendas" element={<OrdersPage />} />
                        <Route path="encomendas/nova" element={<OrderFormPage />} />
                        <Route path="encomendas/:id" element={<OrderDetailPage />} />
                        <Route path="encomendas/:id/editar" element={<OrderFormPage />} />
                        <Route path="producao" element={<ProductionPage />} />
                        <Route path="produtos" element={<ProductsPage />} />
                        <Route path="clientes" element={<CustomersPage />} />
                        <Route path="clientes/:id" element={<CustomerProfilePage />} />
                        <Route path="conta" element={<AccountPage />} />
                        <Route element={<ProtectedRoute roles={["ADMIN"]} />}>
                          <Route path="relatorios" element={<ReportsPage />} />
                          <Route path="definicoes" element={<SettingsPage />} />
                          <Route path="utilizadores" element={<UsersPage />} />
                        </Route>
                        <Route path="*" element={<NotFoundPage />} />
                      </Route>
                    </Route>
                    <Route path="*" element={<Navigate to="/login" replace />} />
                  </Routes>
                </PrintProvider>
              </ConfirmProvider>
            </SettingsProvider>
          </AuthProvider>
        </ToastProvider>
      </ConnectionProvider>
    </BrowserRouter>
  );
}
