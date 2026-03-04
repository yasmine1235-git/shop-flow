import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CartProvider } from "@/lib/cart-context";
import { Layout } from "@/components/layout";
import { AdminLayout } from "@/pages/admin/AdminLayout";
import ProductList from "@/pages/admin/ProductList";
import ChargesList from "@/pages/admin/ChargesList";
import TripsList from "@/pages/admin/TripsList";
import SalesList from "@/pages/admin/SalesList";
import Home from "@/pages/home";
import ProductPage from "@/pages/product";
import Checkout from "@/pages/checkout";
import NotFound from "@/pages/not-found";
import SupplierList from "@/pages/admin/SupplierList";
import CustomersList from "./pages/admin/CustomersList";
import CurrencyRatesList from "./pages/admin/CurrencyRatesList";  

function Router() {
  return (
    <Switch>
      <Route path="/admin/products">
        <AdminLayout>
          <ProductList />
        </AdminLayout>
      </Route>
      <Route path="/admin/charges">
        <AdminLayout>
          <ChargesList />
        </AdminLayout>
      </Route>
      <Route path="/admin/currency-rates">
        <AdminLayout>
          <CurrencyRatesList />
        </AdminLayout>
      </Route>
      <Route path="/admin/customers">
        <AdminLayout>
          <CustomersList />
        </AdminLayout>
      </Route>
      <Route path="/admin/suppliers">
        <AdminLayout>
          <SupplierList />
        </AdminLayout>
      </Route>
      <Route path="/admin/trips">
        <AdminLayout>
          <TripsList />
        </AdminLayout>
      </Route>
      <Route path="/admin/sales">
        <AdminLayout>
          <SalesList />
        </AdminLayout>
      </Route>
      <Route path="/admin">
        <Redirect to="/admin/products" />
      </Route>
      <Route path="/product/:id">
        <Layout>
          <ProductPage />
        </Layout>
      </Route>
      <Route path="/checkout">
        <Layout>
          <Checkout />
        </Layout>
      </Route>      
      <Route path="/sales">
        <Layout>
          <Checkout />
        </Layout>
      </Route>
      <Route path="/">
        <Layout>
          <Home />
        </Layout>
      </Route>
      <Route>
        <Layout>
          <NotFound />
        </Layout>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <CartProvider>
          <Router />
          <Toaster />
        </CartProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
