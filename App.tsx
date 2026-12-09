import { BrowserRouter, Outlet, Route, Routes } from "react-router-dom";
import FloatingChat from "./components/FloatingChat";
import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import ScrollToTop from "./components/ScrollToTop";
import { useSettings } from "./components/SettingsProvider";
import TopInfoBar from "./components/TopInfoBar";
import { useFavicon } from "./hooks/useFavicon";
import About from "./pages/About";
import Catalog from "./pages/Catalog";
import Contact from "./pages/Contact";
import Financing from "./pages/Financing";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import VehicleDetails from "./pages/VehicleDetails";
import AddVehicle from "./pages/admin/AddVehicle";
import AdminLayout from "./pages/admin/AdminLayout";
import AdsGenerator from "./pages/admin/AdsGenerator";
import Dashboard from "./pages/admin/Dashboard";
import Contracts from "./pages/admin/Contracts";
import Customers from "./pages/admin/Customers";
import AdminFinancing from "./pages/admin/Financing";
import Inventory from "./pages/admin/Inventory";
import Leads from "./pages/admin/Leads";
import Login from "./pages/admin/Login";
import Sales from "./pages/admin/Sales";
import SettingsPage from "./pages/admin/Settings";

// Layout for public pages
const PublicLayout = () => (
  <div className="flex flex-col min-h-screen">
    <TopInfoBar />
    <Navbar />
    <main className="flex-1">
      <Outlet />
    </main>
    <Footer />
    <FloatingChat />
  </div>
);

function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/estoque" element={<Catalog />} />
        <Route path="/estoque/:id" element={<VehicleDetails />} />
        <Route path="/sobre" element={<About />} />
        <Route path="/contato" element={<Contact />} />
        <Route path="/financiamento" element={<Financing />} />
        <Route path="/termos" element={<Terms />} />
        <Route path="/privacidade" element={<Privacy />} />
        {/* 404 - exibe com Navbar e Footer */}
        <Route path="*" element={<NotFound />} />
      </Route>

      {/* Admin Routes */}
      <Route path="/admin/login" element={<Login />} />

      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="estoque" element={<Inventory />} />
        <Route path="estoque/novo" element={<AddVehicle />} />
        <Route path="estoque/editar/:id" element={<AddVehicle />} />
        <Route path="vendas" element={<Sales />} />
        <Route path="leads" element={<Leads />} />
        <Route path="clientes" element={<Customers />} />
        <Route path="financiamento" element={<AdminFinancing />} />
        <Route path="contratos" element={<Contracts />} />
        <Route path="anuncios" element={<AdsGenerator />} />
        <Route path="configuracoes" element={<SettingsPage />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  const { settings } = useSettings();

  // Atualizar favicon dinamicamente
  useFavicon(settings.favicon);

  return (
    <BrowserRouter>
      <ScrollToTop />
      <AppRoutes />
    </BrowserRouter>
  );
}
