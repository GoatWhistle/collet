import { createBrowserRouter } from "react-router"
import { lazyPage } from "./lazy-page"
import { RootError } from "./root-error/root-error"
import { RootLayout } from "./root-layout/root-layout"
import { RouteFallback } from "./route-fallback/route-fallback"

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    errorElement: <RootError />,
    hydrateFallbackElement: <RouteFallback />,
    children: [
      { index: true, lazy: lazyPage(() => import("@/pages/home/home-page"), "HomePage") },
      { path: "runs/:runId", lazy: lazyPage(() => import("@/pages/run/run-page"), "RunPage") },
      {
        path: "runs/:runId/compare/:otherId",
        lazy: lazyPage(() => import("@/pages/compare/compare-page"), "ComparePage"),
      },
      {
        path: "reference",
        lazy: lazyPage(() => import("@/pages/reference/reference-page"), "ReferencePage"),
      },
      { path: "model", lazy: lazyPage(() => import("@/pages/model/model-page"), "ModelPage") },
      {
        path: "*",
        lazy: lazyPage(() => import("@/pages/not-found/not-found-page"), "NotFoundPage"),
      },
    ],
  },
])
