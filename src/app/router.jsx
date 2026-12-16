import { createBrowserRouter, Navigate } from "react-router";

import AppLayout from "./layout/AppLayout";

import LiferayCallback from "../auth/LiferayCallback";

import customerContentRoutes from "../features/customer-content/routes";

import downloadsRoutes from "../features/downloads/routes";

import accountsRoutes from "../features/accounts/routes";

import blogsRoutes from "../features/blogs/routes";

import administrationRoutes from "../features/administration/routes";
 
const page = (title) => <h1 className="p-6 text-2xl font-bold">{title}</h1>;
 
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

      ...blogsRoutes,

      ...customerContentRoutes,

      ...administrationRoutes,

      { path: "data-management", element: page("Data Management") },

      { path: "commerce", element: page("Commerce") },

      { path: "marketing-management", element: page("Marketing Management") },

      { path: "marketing-accelerator", element: page("Marketing Accelerator") },

      { path: "small-business-data", element: page("Small Business Data") },

      { path: "resource-center", element: page("Resource Center") },

      ...downloadsRoutes,

      { path: "notifications", element: page("Notifications") },

      { path: "profile", element: page("User Profile") },

      { path: "*", element: page("Page not found") },

    ],

  },

]);
 