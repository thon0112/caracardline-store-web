import { useEffect } from "react";
import { Route, Switch, useLocation } from "wouter";
import { trackPageView } from "./analytics.js";
import { SiteFooter } from "./components/SiteFooter.js";
import { SiteHeader } from "./components/SiteHeader.js";
import { WhatsAppFloat } from "./components/WhatsAppFloat.js";
import { AuthProvider } from "./auth-context.js";
import { CartProvider } from "./cart-context.js";
import { zhHant } from "./locale/zh-Hant.js";
import { ToastProvider } from "./toast-context.js";
import { CatalogPage } from "./pages/CatalogPage.js";
import { HomePage } from "./pages/HomePage.js";
import { ProductPage } from "./pages/ProductPage.js";
import { CartPage } from "./pages/CartPage.js";
import { CheckoutPage } from "./pages/CheckoutPage.js";
import { OrderPage } from "./pages/OrderPage.js";
import { TrackOrderPage } from "./pages/TrackOrderPage.js";
import { GradingStatusPage } from "./pages/GradingStatusPage.js";
import { AccountPage } from "./pages/AccountPage.js";
import { AboutPage } from "./pages/AboutPage.js";
import { DisclaimerPage } from "./pages/DisclaimerPage.js";
import { OtherServicesPage } from "./pages/OtherServicesPage.js";
import { CardRepairServicePage } from "./pages/CardRepairServicePage.js";
import { ShippingPolicyPage } from "./pages/ShippingPolicyPage.js";
import { RefundPolicyPage } from "./pages/RefundPolicyPage.js";
import { useDocumentMeta } from "./document-meta.js";
import { PAGE_META } from "./page-meta.js";

function NotFoundPage() {
  useDocumentMeta(PAGE_META.notFound);
  return <p className="text-[var(--muted)]">{zhHant.notFound}</p>;
}

function AppShell() {
  const [location] = useLocation();

  useEffect(() => {
    const id = requestAnimationFrame(() =>
      trackPageView(location, document.title),
    );
    return () => cancelAnimationFrame(id);
  }, [location]);

  return (
    <div className="flex min-h-screen w-full flex-col bg-[var(--bg)] text-[var(--fg)]">
      <SiteHeader />
      <div
        className={`shell flex min-h-0 w-full flex-1 flex-col pb-12 ${
          location === "/"
            ? ""
            : location.startsWith("/item/")
              ? "md:pt-3"
              : "pt-3"
        }`}
      >
      <main
        className={`min-h-0 min-w-0 w-full flex-1 ${
          location === "/" || location.startsWith("/item/")
            ? "overflow-x-visible"
            : "overflow-x-clip"
        }`}
      >
        <Switch>
          <Route path="/" component={HomePage} />
          <Route path="/catalog/:type" component={CatalogPage} />
          <Route path="/catalog" component={CatalogPage} />
          <Route path="/cart" component={CartPage} />
          <Route path="/checkout" component={CheckoutPage} />
          <Route path="/account" component={AccountPage} />
          <Route path="/track" component={TrackOrderPage} />
          <Route path="/grading-status" component={GradingStatusPage} />
          <Route path="/order/:orderId" component={OrderPage} />
          <Route path="/item/:slug" component={ProductPage} />
          <Route path="/about" component={AboutPage} />
          <Route path="/services" component={OtherServicesPage} />
          <Route path="/card-repair" component={CardRepairServicePage} />
          <Route path="/disclaimer" component={DisclaimerPage} />
          <Route path="/shipping" component={ShippingPolicyPage} />
          <Route path="/refund" component={RefundPolicyPage} />
          <Route component={NotFoundPage} />
        </Switch>
      </main>
      </div>
      <SiteFooter />
      <WhatsAppFloat />
    </div>
  );
}

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <CartProvider>
          <AppShell />
        </CartProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
