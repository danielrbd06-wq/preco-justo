import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./index.css";
import { prepararSessaoNova } from "./sessaoNova.js";
// Fonte Poppins guardada no próprio app (Bloco 14): sem Google Fonts, funciona offline.
import "@fontsource/poppins/latin-300.css";
import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-500.css";
import "@fontsource/poppins/latin-600.css";
import "@fontsource/poppins/latin-700.css";

// Página nova para testes (Issue #74): /?novo apaga os dados antes de abrir o app.
prepararSessaoNova()
  .catch(() => {})
  .finally(() => {
    ReactDOM.createRoot(document.getElementById("root")).render(
      <React.StrictMode>
        <App />
      </React.StrictMode>,
    );
  });
