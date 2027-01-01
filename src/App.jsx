import { Suspense, useRef } from "react";
import { Loading } from "./components/ui/loading";
import { useAuthStore } from "./stores/authStore";
import { createPath, Navigate, Outlet, ScrollRestoration, useLocation } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import NavBar from "./components/NavBar";
import BackToTop from "./components/BackToTop";
import Footer from "./components/Footer";

const App = () => {
  const mainRef = useRef(null);
  const location = useLocation();
  const unverified = useAuthStore(state => state.user && state.needsVerification);
  if (unverified) return <Navigate replace to="/auth/verify-email" state={{ returnTo: createPath(location) }} />;

  return (
    <div>
      <NavBar />
      <main ref={mainRef} tabIndex={-1} className="pt-16 min-h-screen outline-none">
        <Suspense fallback={<Loading className="min-h-[calc(100dvh-4rem)]" />}>
          <Outlet />
        </Suspense>
        <Toaster position="bottom-left" toastOptions={{
          className: "mc-ui",
          style: {
            background: "var(--color-popover)",
            color: "var(--color-popover-foreground)",
            border: "1px solid var(--color-border)",
          },
        }} />
        <ScrollRestoration getKey={({ pathname, key }) => pathname === "/forums/new" ? key : pathname} />
        <BackToTop mainRef={mainRef} />
      </main>
      <Footer />
    </div>
  );
};

export default App;
