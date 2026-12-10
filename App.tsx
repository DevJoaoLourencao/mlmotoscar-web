import { lazy, Suspense } from "react";
import { BrowserRouter, Outlet, Route, Routes } from "react-router-dom";
import FloatingChat from "./components/FloatingChat";
import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import ScrollToTop from "./components/ScrollToTop";
import { useSettings } from "./components/SettingsProvider";
import TopInfoBar from "./components/TopInfoBar";
import { useFavicon } from "./hooks/useFavicon";
import Home from "./pages/Home";

/*
  Só a home entra no pacote inicial.
  
  Antes tudo ia junto num arquivo de 1,46 MB: quem abria o site público
  baixava o painel inteiro, o gerador de PDF dos contratos e o gerador de
  anúncios para ver uma página de veículo. Cada rota agora é um pedaço
  separado, carregado quando a pessoa chega nela.
*/
const Catalog = lazy(() => import("./pages/Catalog"));
const VehicleDetails = lazy(() => import("./pages/VehicleDetails"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const Financing = lazy(() => import("./pages/Financing"));
const Terms = lazy(() => import("./pages/Terms"));
const Privacy = lazy(() => import("./pages/Privacy"));
const NotFound = lazy(() => import("./pages/NotFound"));

const Login = lazy(() => import("./pages/admin/Login"));
const AdminLayout = lazy(() => import("./pages/admin/AdminLayout"));
const Dashboard = lazy(() => import("./pages/admin/Dashboard"));
const Inventory = lazy(() => import("./pages/admin/Inventory"));
const AddVehicle = lazy(() => import("./pages/admin/AddVehicle"));
const Sales = lazy(() => import("./pages/admin/Sales"));
const Leads = lazy(() => import("./pages/admin/Leads"));
const Customers = lazy(() => import("./pages/admin/Customers"));
const AdminFinancing = lazy(() => import("./pages/admin/Financing"));
const Contracts = lazy(() => import("./pages/admin/Contracts"));
const AdsGenerator = lazy(() => import("./pages/admin/AdsGenerator"));
const SettingsPage = lazy(() => import("./pages/admin/Settings"));

/** Enquanto o pedaço da rota chega. Discreto de propósito: na maioria das
 *  navegações o arquivo já está em cache e isso nem pisca. */
const RouteFallback = () => (
  <div className="flex min-h-[60vh] items-center justify-center">
    <div className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-primary" />
  </div>
);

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
    <Suspense fallback={<RouteFallback />}>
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
    </Suspense>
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
