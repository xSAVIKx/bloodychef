/// <reference types="vite/client" />
import { render } from "preact";
import { DocsPage } from "../pages/DocsPage";
import "../styles/tokens.css";
import "../styles/site.css";

render(<DocsPage />, document.getElementById("app")!);
