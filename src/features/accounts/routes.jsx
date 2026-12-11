import { Outlet } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import AccountsList from "./pages/AccountsList";
import ClientForm from "./pages/ClientForm";

const queryClient = new QueryClient();

function AccountsRoot() {
  return (
    <QueryClientProvider client={queryClient}>
      <Outlet />
    </QueryClientProvider>
  );
}

export default [
  {
    element: <AccountsRoot />,
    children: [
      { path: "accounts", element: <AccountsList /> },
      { path: "accounts/new", element: <ClientForm /> },
      { path: "accounts/:id/edit", element: <ClientForm /> },
    ],
  },
];