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

// Página nova para testes (Issues #74 e #80): /?novo começa do zero; se o
// aparelho já tem dados de um negócio, o app pergunta antes de apagar.
prepararSessaoNova()
  .catch(() => "nenhuma")
  .then((resultado) => {
    ReactDOM.createRoot(document.getElementById("root")).render(
      <React.StrictMode>
        <App perguntarSessaoNova={resultado === "perguntar"} />
      </React.StrictMode>,
    );
  });
