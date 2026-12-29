/// <reference types="vite/client" />
import { hydrate, render } from "preact";
import { BenchmarksPage } from "../pages/BenchmarksPage";
import "../styles/tokens.css";
import "../styles/site.css";

const root = document.getElementById("app")!;
if (root.hasChildNodes()) hydrate(<BenchmarksPage />, root);
else render(<BenchmarksPage />, root);
