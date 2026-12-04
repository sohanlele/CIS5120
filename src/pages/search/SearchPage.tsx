import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { APARTMENTS } from '../../data/sampleData';
import { DemoBar } from '../../components/DemoControls';
import { Icon } from '../../components/Icon';
import { TopNav } from '../../components/TopNav';
import { EXAMPLE_QUERY, searchPath, searchSampleListings, setLastSearch } from '../../lib/search';

/** "Find a place": a deterministic search over the sample listings. The query lives in the URL (?q=),
 *  so results survive navigation and browser back/forward work. */
export function SearchPage() {
  const [params] = useSearchParams();
  const submitted = params.get('q'); // null until a search has run
  // remount the form when the URL's query changes (back/forward), so the field shows that search
  return <SearchView key={submitted ?? ''} submitted={submitted} />;
}

function SearchView({ submitted }: { submitted: string | null }) {
  const navigate = useNavigate();
  const [value, setValue] = useState(submitted ?? EXAMPLE_QUERY);
  const [error, setError] = useState<string | null>(null);
  const results = submitted ? searchSampleListings(submitted) : [];
  const showsNoResults = submitted !== null && results.length === 0;

  const run = (query: string) => {
    const q = query.replace(/\s+/g, ' ').trim();
    if (!q) {
      setError('Enter a school or area');
      return;
    }
    setError(null);
    setLastSearch(q);
    navigate(searchPath(q), { replace: q === submitted });
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    run(value);
  };

  const useExample = () => {
    setValue(EXAMPLE_QUERY);
    run(EXAMPLE_QUERY);
  };

  return (
    <>
      <TopNav active="find" />
      <main className="page col gap20">
        <h1 className="t-h1">Find a place</h1>

        <form className="card pad col gap8 search-form" onSubmit={onSubmit} role="search" data-testid="search-form" noValidate>
          <label className="t-label" htmlFor="search-query">
            School or area
          </label>
          <div className="row gap8 search-row">
            <input
              id="search-query"
              className="field grow"
              type="search"
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                if (error) setError(null);
              }}
              aria-invalid={!!error}
              aria-describedby={error ? 'search-error search-note' : 'search-note'}
              data-testid="search-input"
            />
            <button type="submit" className="btn primary" data-testid="search-button">
              <Icon name="search" /> Search
            </button>
          </div>
          {error && (
            <div className="row gap12 wrap-items">
              <p className="field-error" id="search-error" role="alert" data-testid="search-error">
                {error}
              </p>
              {!showsNoResults && (
                <button type="button" className="btn secondary sm" onClick={useExample} data-testid="search-example">
                  <Icon name="search" /> Search near UPenn
                </button>
              )}
            </div>
          )}
          <p className="t-caption muted row gap4" id="search-note">
            <Icon name="info" size={13} /> Search sample listings
          </p>
        </form>

        {submitted !== null && (
          <section className="col gap12" aria-live="polite" data-testid="search-results">
            {results.length > 0 ? (
              <>
                <p className="t-body-strong" data-testid="results-count">
                  {results.length} sample apartment found
                </p>
                <ul className="col gap16">
                  {results.map((id) => {
                    const apt = APARTMENTS[id];
                    return (
                      <li key={id} className="card shortlist-card" data-testid={`result-${id}`}>
                        <img src={apt.hero} alt={apt.heroAlt} />
                        <div className="col gap12 grow">
                          <span className="chip sample self-start">
                            <Icon name="info" size={13} /> Sample listing · address, rent and distance are fictional
                          </span>
                          <h2 className="t-h2">{apt.title}</h2>
                          <div className="row gap16 wrap-items muted">
                            <span className="row t-body-strong listing-rent">
                              <Icon name="bookmark" /> {apt.rent}
                            </span>
                            <span className="row">
                              <Icon name="walk" /> {apt.walk}
                            </span>
                            <span className="row">
                              <Icon name="pin" /> {apt.area}
                            </span>
                            <span className="row">
                              <Icon name="home" /> {apt.layout}
                            </span>
                          </div>
                          <button type="button" className="btn primary self-start" onClick={() => navigate('/')} data-testid="view-apartment">
                            View apartment
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : (
              <div className="card pad col gap12 narrow-card" data-testid="no-results">
                <p className="t-body-strong">No sample apartments found for this search</p>
                <button type="button" className="btn secondary self-start" onClick={useExample} data-testid="search-example">
                  <Icon name="search" /> Search near UPenn
                </button>
              </div>
            )}
          </section>
        )}
      </main>
      <DemoBar />
    </>
  );
}
