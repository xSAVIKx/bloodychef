/// <reference types="vite/client" />
import { render } from "preact";
import { App } from "../App";
import { swScope, swUrl } from "../lib/paths";
import "../styles/tokens.css";
import "../styles.css";

render(<App />, document.getElementById("app")!);

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(swUrl(), { scope: swScope() }).catch(() => {});
  });
}
