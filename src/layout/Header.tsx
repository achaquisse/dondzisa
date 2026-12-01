import { display } from "../components/render.ts";

/** Page title and subtitle under the top bar. */
export function Header({ v }) {
  return (
    <header className="page-header">
      <h1 className="page-title">{display(v.title)}</h1>
      <div className="page-subtitle">{display(v.subtitle)}</div>
    </header>
  );
}
