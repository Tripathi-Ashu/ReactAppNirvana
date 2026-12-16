import { RouterProvider } from "react-router";
import { AuthGuard } from "../auth/AuthGuard";
import router from "./router";


export default function App() {
  return (
    <AuthGuard>
      <RouterProvider router={router} />
    </AuthGuard>
  );
}