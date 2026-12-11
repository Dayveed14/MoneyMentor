import { Link } from "react-router-dom";
import { useSeo } from "../lib/seo";
import "./NotFound.css";

function NotFound() {
  useSeo({ title: "Page not found", noindex: true });
  return (
    <section className="not-found">
      <p className="not-found-code">404</p>
      <h1>Page not found</h1>
      <p>The page you're looking for doesn't exist or has moved.</p>
      <Link to="/" className="savingsButton">
        Back to home
      </Link>
    </section>
  );
}
export default NotFound;
