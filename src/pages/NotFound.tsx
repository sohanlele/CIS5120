import { Link } from 'react-router-dom';
import { TopNav } from '../components/TopNav';

const DEFAULT_MESSAGE = 'This page or item doesn’t exist anymore — it may have been removed or the demo was reset.';

export function NotFound({ title = 'Nothing here', message = DEFAULT_MESSAGE, linkTo = '/', linkLabel = 'Back to apartment' }) {
  return (
    <>
      <TopNav />
      <main className="page">
        <div className="card pad col gap12 narrow-card">
          <h1 className="t-h2">{title}</h1>
          <p className="t-body muted">{message}</p>
          <Link className="btn primary self-start" to={linkTo}>
            {linkLabel}
          </Link>
        </div>
      </main>
    </>
  );
}
