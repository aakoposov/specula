import { createBrowserRouter, Navigate } from "react-router";
import { Layout } from "./components/Layout";
import { RequireAuth } from "./lib/auth";
import { LandingPage } from "./pages/LandingPage";
import { Login } from "./pages/Login";
import { Register } from "./pages/Register";
import { PricePrediction } from "./pages/PricePrediction";
import { Alerts } from "./pages/Alerts";
import { LogoOptions } from "./pages/LogoOptions";
import { HelpSupport } from "./pages/HelpSupport";
import { Home } from "./pages/Home";
import { Profile } from "./pages/Profile";
import { MyProducts } from "./pages/MyProducts";
import { KnowledgeBase } from "./pages/KnowledgeBase";
import { Notifications } from "./pages/Notifications";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: LandingPage,
  },
  {
    path: "/login",
    Component: Login,
  },
  {
    path: "/register",
    Component: Register,
  },
  {
    path: "/logo-options",
    Component: LogoOptions,
  },
  {
    path: "/dashboard",
    element: (
      <RequireAuth>
        <Layout />
      </RequireAuth>
    ),
    children: [
      { index: true, Component: Home },
      { path: "prediction", Component: PricePrediction },
      { path: "products", Component: MyProducts },
      { path: "knowledge", Component: KnowledgeBase },
      { path: "news", Component: Alerts },
      { path: "alerts", Component: Notifications },
      { path: "profile", Component: Profile },
      { path: "help", Component: HelpSupport },
      { path: "competitors", element: <Navigate to="/dashboard/prediction" replace /> },
    ],
  },
]);
