/// <reference types="vite/client" />
import { render } from "preact";
import { BenchmarksPage } from "../pages/BenchmarksPage";
import "../styles/tokens.css";
import "../styles/site.css";

render(<BenchmarksPage />, document.getElementById("app")!);
