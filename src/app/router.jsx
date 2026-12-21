import { createBrowserRouter, Navigate } from "react-router";

import AppLayout from "./layout/AppLayout";

import ComingSoon from "./pages/ComingSoon";

import LiferayCallback from "../auth/LiferayCallback";

import customerContentRoutes from "../features/customer-content/routes";

import downloadsRoutes from "../features/downloads/routes";

import accountsRoutes from "../features/accounts/routes";

import blogsRoutes from "../features/blogs/routes";

import administrationRoutes from "../features/administration/routes";
 
const comingSoon = (title, description) => (
  <ComingSoon title={title} description={description} />
);
 
export default createBrowserRouter([

  {

    path: "/liferay/callback",

    element: <LiferayCallback />,

  },

  {

    path: "/",

    element: <AppLayout />,

    children: [

      { index: true, element: <Navigate to="/accounts" replace /> },

      ...accountsRoutes,

      { path: "coming-soon", element: comingSoon("Account Details", "A detailed view for this client is being prepared.") },

      ...blogsRoutes,

      ...customerContentRoutes,

      ...administrationRoutes,

      { path: "data-management", element: comingSoon("Data Management", "A clearer way to organize your company, opportunity and contracting data is on the way.") },

      { path: "commerce", element: comingSoon("Commerce", "Commerce tools for your GovCon workflow are being prepared for this workspace.") },

      { path: "marketing-management", element: comingSoon("Marketing Management", "Marketing planning tools built around your government contracting work are taking shape.") },

      { path: "marketing-accelerator", element: comingSoon("Marketing Accelerator", "Campaign resources and marketing tools for your GovCon team are being prepared.") },

      { path: "small-business-data", element: comingSoon("Small Business Data", "Small-business research and data tools will be available in this section soon.") },

      { path: "resource-center", element: comingSoon("Resource Center", "Guides and resources to support your contracting journey are being gathered here.") },

      ...downloadsRoutes,

      { path: "notifications", element: comingSoon("Notifications", "Your updates and workspace notifications will be organized here.") },

      { path: "profile", element: comingSoon("Your Profile", "Profile settings and account preferences are being prepared for this workspace.") },

      { path: "*", element: <h1 className="p-6 text-2xl font-bold">Page not found</h1> },

    ],

  },

]);
 
