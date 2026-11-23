import type { ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { RENTER } from '../data/sampleData';
import { useStore } from '../state/useStore';
import { currentTourFor, tourPath } from '../state/selectors';
import { Icon } from './Icon';

type Section = 'find' | 'tours' | 'messages';

export function TopNav({ active }: { active?: Section }) {
  const { state } = useStore();
  const tour = currentTourFor(state, 'baltimore');
  const cls = (section: Section) => `navitem ${active === section ? 'active' : ''}`;

  return (
    <header className="topnav">
      <Wordmark />
      <nav aria-label="Main">
        <NavLink to="/" className={cls('find')} end>
          <Icon name="search" /> Find a place
        </NavLink>
        <NavLink to={tour ? tourPath(tour) : '/'} className={cls('tours')}>
          <Icon name="calendar" /> My tours
        </NavLink>
        <NavLink to="/messages" className={cls('messages')}>
          <Icon name="message" /> Messages
        </NavLink>
        {/* No shortlist page in this prototype's scope. */}
        <span className="navitem inert" title="Not part of this prototype">
          <Icon name="bookmark" /> Shortlist
        </span>
      </nav>
      <div className="user" aria-label={`Signed in as ${RENTER.name}`} data-testid="renter">
        <span className="avatar" aria-hidden="true">
          {RENTER.initial}
        </span>
        {RENTER.name}
      </div>
    </header>
  );
}

export const Wordmark = () => (
  <Link to="/" className="wordmark" aria-label="NearBy home">
    Near<span>By</span>
  </Link>
);

export function BackLink({ to, children }: { to?: string; children: ReactNode }) {
  const navigate = useNavigate();
  return (
    <button type="button" className="backlink" onClick={() => (to ? navigate(to) : navigate(-1))}>
      <Icon name="chevron-left" />
      {children}
    </button>
  );
}
