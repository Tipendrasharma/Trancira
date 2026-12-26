
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    {/* AuthProvider yahan se hata diya, kyunki App.jsx ke andar already hai */}
    <App />
  </BrowserRouter>
);