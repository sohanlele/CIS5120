import type { ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { RENTER } from '../data/sampleData';
import { getLastSearch, searchPath } from '../lib/search';
import { Icon } from './Icon';
import logoY from '../assets/logo-y.svg';

type Section = 'find' | 'tours' | 'messages' | 'shortlist';

export function TopNav({ active }: { active?: Section }) {
  const cls = (section: Section) => `navitem ${active === section ? 'active' : ''}`;

  return (
    <header className="topnav">
      <Wordmark />
      <nav aria-label="Main">
        <NavLink to={searchPath(getLastSearch())} className={cls('find')} end>
          <Icon name="search" /> Find a place
        </NavLink>
        <NavLink to="/tours" className={`${cls('tours')} nav-right-start`} end>
          <Icon name="calendar" /> My tours
        </NavLink>
        <NavLink to="/messages" className={cls('messages')}>
          <Icon name="message" /> Messages
        </NavLink>
        <NavLink to="/shortlist" className={cls('shortlist')}>
          <Icon name="bookmark" /> Shortlist
        </NavLink>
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

/** The NearBy logo (Figma "Group 1"): "Near" in chestnut, "B" in sky, and the sky "y" whose tail underlines the B. */
export const Logo = ({ size }: { size?: number }) => (
  <span className="logo" style={size ? { fontSize: size } : undefined} aria-hidden="true">
    <span className="logo-near">Near</span>
    <span className="logo-b">B</span>
    <img className="logo-y" src={logoY} alt="" />
  </span>
);

export const Wordmark = () => (
  <Link to="/" className="wordmark" aria-label="NearBy home">
    <Logo />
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
