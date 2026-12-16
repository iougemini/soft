import { lazy, Suspense, useEffect } from "react";
import { RouterProvider, useRouter } from "./lib/router";
import { ThemeProvider } from "./lib/theme";
import { HomePage } from "./pages/HomePage";

const AdminPage = lazy(() => import("./pages/AdminPage").then(m => ({ default: m.AdminPage })));

function Routes() {
  const { path } = useRouter();
  useEffect(() => {
    document.title = path === "/admin" ? "目录管理 · 装机必备" : "装机必备软件合集";
  }, [path]);
  if (path === "/admin") return (
    <Suspense fallback={<main className="container admin-shell" role="status">正在加载目录管理…</main>}>
      <AdminPage />
    </Suspense>
  );
  return <HomePage />;
}

export function App() {
  return (
    <ThemeProvider>
      <RouterProvider>
        <Routes />
      </RouterProvider>
    </ThemeProvider>
  );
}
