import { Suspense } from "react";
import { Loading } from "./components/ui/loading";
import { Outlet, ScrollRestoration } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import NavBar from "./components/NavBar";
import Footer from "./components/Footer";

const App = () => {
  
  return (
    <div>
      <NavBar />
      <main className="pt-16 min-h-screen">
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
      </main>
      <Footer />
    </div>
  );
};

export default App;
