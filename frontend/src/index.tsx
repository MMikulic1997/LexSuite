import ReactDOM from "react-dom/client";
import { ThemeProvider } from "./context/themeContext";
import App from "./App";
import "@mantine/core/styles.css";
import "./index.css";

const root = ReactDOM.createRoot(
  document.getElementById("root") as HTMLElement,
);
root.render(
  <ThemeProvider>
    <App />
  </ThemeProvider>,
);
