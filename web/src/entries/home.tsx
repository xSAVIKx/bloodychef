/// <reference types="vite/client" />
import { hydrate, render } from "preact";
import { HomePage } from "../pages/HomePage";
import "../styles/tokens.css";
import "../styles/site.css";

const root = document.getElementById("app")!;
if (root.hasChildNodes()) hydrate(<HomePage />, root);
else render(<HomePage />, root);
