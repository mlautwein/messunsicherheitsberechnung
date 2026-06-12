import { RouterProvider } from "react-router-dom";
import { AppProviders } from "./providers/AppProviders";
import { UnsavedChangesGuard } from "./UnsavedChangesGuard";
import { router } from "./router";

export function App() {
  return (
    <AppProviders>
      <UnsavedChangesGuard />
      <RouterProvider router={router} />
    </AppProviders>
  );
}
