import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Rodado com `vite web`: a raiz do front é esta pasta.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true },
});
