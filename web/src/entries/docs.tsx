/// <reference types="vite/client" />
import { hydrate, render } from "preact";
import { DocsPage } from "../pages/DocsPage";
import "../styles/tokens.css";
import "../styles/site.css";

const root = document.getElementById("app")!;
if (root.hasChildNodes()) hydrate(<DocsPage />, root);
else render(<DocsPage />, root);
