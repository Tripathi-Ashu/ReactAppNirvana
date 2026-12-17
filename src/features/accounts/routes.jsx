import AccountsList from "./pages/AccountsList";
import ClientForm from "./pages/ClientForm";
import AccountsRoot from "./AccountsRoot";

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
