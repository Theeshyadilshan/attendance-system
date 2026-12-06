import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { AuthProvider } from "./auth/AuthProvider";
import keycloak from "./auth/keycloak";
import "./index.css";

async function bootstrap() {
  let initError: string | null = null;

  try {
    const authenticated = await keycloak.init({
      onLoad: "check-sso",
      pkceMethod: "S256",
      checkLoginIframe: false,
    });
    console.log("Authenticated:", authenticated);
  } catch (error) {
    initError =
      error instanceof Error
        ? error.message
        : "Failed to initialize Keycloak authentication.";
    console.error("Keycloak init failed:", error);
  }

  ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <BrowserRouter>
        <AuthProvider initialError={initError}>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </React.StrictMode>
  );
}

bootstrap();
