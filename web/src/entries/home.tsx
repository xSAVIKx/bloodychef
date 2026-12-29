/// <reference types="vite/client" />
import { render } from "preact";
import { HomePage } from "../pages/HomePage";
import "../styles/tokens.css";
import "../styles/site.css";

render(<HomePage />, document.getElementById("app")!);
