import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { lazy, type ReactNode, Suspense, useState } from "react";
import { HashRouter, Route, Routes } from "react-router";
import { Toaster } from "sonner";
import { IntlProvider, useTranslations } from "use-intl";

import { ApiError } from "@/api/client";
import { KeyForm } from "@/components/key-form";
import { Layout } from "@/components/layout";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { useMe } from "@/hooks/use-me";
import messages from "@/messages/en.json";
import { CertificatesPage } from "@/pages/certificates";
import { EditPage } from "@/pages/edit";
import { HistoryPage } from "@/pages/history";
import { NotFoundPage } from "@/pages/not-found";
import { OverviewPage } from "@/pages/overview";
import { PoolsPage } from "@/pages/pools";
import { SettingsPage } from "@/pages/settings";
import { TablesPage } from "@/pages/tables";
import { TrafficPage } from "@/pages/traffic";
import { VirtualServerPage } from "@/pages/virtual-server";
import { VirtualServersPage } from "@/pages/virtual-servers";

// It brings an editor, which is as large as everything else.
const ConfigPage = lazy(async () => ({ default: (await import("@/pages/config")).ConfigPage }));

/** What every page and every test needs around it. */
export function Providers({ children }: { children: ReactNode }) {
  const [queries] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 5000 } } }),
  );
  return (
    <QueryClientProvider client={queries}>
      <IntlProvider locale="en" messages={messages} timeZone="UTC">
        {children}
      </IntlProvider>
    </QueryClientProvider>
  );
}

export function App() {
  return (
    <Providers>
      <Entrance>
        <HashRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<OverviewPage />} />
              <Route path="virtual-servers" element={<VirtualServersPage />} />
              <Route path="virtual-servers/:name" element={<VirtualServerPage />} />
              <Route path="pools" element={<PoolsPage />} />
              <Route path="traffic" element={<TrafficPage />} />
              <Route path="certificates" element={<CertificatesPage />} />
              <Route path="tables" element={<TablesPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="edit/:setting/:entry?" element={<EditPage />} />
              <Route
                path="config"
                element={
                  <Suspense fallback={<Loading />}>
                    <ConfigPage />
                  </Suspense>
                }
              />
              <Route path="history" element={<HistoryPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </HashRouter>
      </Entrance>
      <Toaster position="bottom-right" theme="system" />
    </Providers>
  );
}

/** Asks who this is before anything else, and for a key if the gateway wants one. */
function Entrance({ children }: { children: ReactNode }) {
  const t = useTranslations("layout");
  const me = useMe();
  if (me.isPending) {
    return (
      <div className="p-6">
        <Loading />
      </div>
    );
  }
  if (me.error instanceof ApiError && [401, 403].includes(me.error.status)) {
    return <KeyForm onKey={() => void me.refetch()} />;
  }
  if (me.error) {
    return (
      <Notice kind="critical" className="m-6">
        {t("lost", { reason: me.error.message })}
      </Notice>
    );
  }
  return children;
}
