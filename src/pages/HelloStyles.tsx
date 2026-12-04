import type { QuestionStatus } from '../state/types';
import { FollowUpSentChip, SourceChip, StatusChip } from '../components/StatusChip';
import { Icon } from '../components/Icon';
import { ICON_NAMES } from '../components/iconPaths';
import { ObservationMarker } from '../components/ObservationMarker';
import { PinBadge } from '../components/PinBadge';
import { TopNav } from '../components/TopNav';
import { DemoBar } from '../components/DemoControls';

// Assignment check: every text style, color and icon from the style guide, plus buttons and request statuses.

const TEXT_STYLES = [
  ['Page title', 't-h1', 'Inter SemiBold 30/38'],
  ['Section heading', 't-h2', 'Inter SemiBold 20/28'],
  ['Subheading', 't-h3', 'Inter SemiBold 16/24'],
  ['Body L', 't-body-l', 'Inter Regular 16/24'],
  ['Body', 't-body', 'Inter Regular 14/21'],
  ['Body strong', 't-body-strong', 'Inter SemiBold 14/21'],
  ['Label', 't-label', 'Inter Medium 13/18'],
  ['Caption', 't-caption', 'Inter Regular 12/16'],
  ['Caption strong', 't-caption-strong', 'Inter SemiBold 12/16'],
];

const COLOR_GROUPS: [string, [string, string][]][] = [
  [
    'Base · beige and dark grey',
    [
      ['Page background', '--bg'],
      ['Cards', '--surface'],
      ['Secondary surface', '--surface-muted'],
      ['Border', '--border'],
      ['Border strong', '--border-strong'],
      ['Text (headings, body)', '--text-1'],
      ['Text secondary', '--text-2'],
    ],
  ],
  [
    'Beige · navbar and selected supporting panels',
    [
      ['Beige', '--beige'],
      ['Beige border', '--beige-border'],
      ['Secondary text on beige', '--text-on-beige'],
    ],
  ],
  [
    'Ocean blue · primary actions, active nav, selected controls, focus',
    [
      ['Primary button, focus', '--action'],
      ['Hover; active nav on beige', '--action-hover'],
      ['Selected background', '--action-50'],
    ],
  ],
  [
    'Brand',
    [['Wordmark “By” only', '--brand']],
  ],
  [
    'Renter sticky notes and pins',
    [
      ['Sticky', '--sticky'],
      ['Sticky border', '--sticky-border'],
      ['Sticky ink', '--sticky-ink'],
    ],
  ],
  [
    'Guide annotations',
    [
      ['Guide text and icons', '--guide'],
      ['Guide background', '--guide-50'],
    ],
  ],
  [
    'Status',
    [
      ['Answered', '--ok'],
      ['Answered pale', '--ok-50'],
      ['Checking / couldn’t verify', '--warn'],
      ['Checking pale', '--warn-50'],
      ['Pending / not answered', '--pending'],
      ['Error and live only', '--danger'],
    ],
  ],
];

const STATUSES: QuestionStatus[] = ['to_check', 'checking', 'answered', 'couldnt_verify', 'not_answered'];

export function HelloStyles() {
  const rootStyle = getComputedStyle(document.documentElement);
  return (
    <>
      <TopNav />
    <main className="page col gap24">
      <div>
        <h1 className="t-h1">Hello styles</h1>
        <p className="t-body muted">Visual-refresh styles: beige and dark grey with an ocean-blue accent; brown only in the wordmark; yellow only for renter questions.</p>
      </div>

      <section className="card pad col gap12">
        <h2 className="t-h2">Typography</h2>
        {TEXT_STYLES.map(([name, className, spec]) => (
          <div key={name} className="row gap16 type-sample">
            <span className="t-caption muted">
              {name} · {spec}
            </span>
            <span className={className}>The quick brown fox · NearBy</span>
          </div>
        ))}
      </section>

      <section className="card pad col gap16">
        <h2 className="t-h2">Colors</h2>
        {COLOR_GROUPS.map(([group, colors]) => (
          <div key={group} className="col gap8">
            <h3 className="t-h3">{group}</h3>
            <div className="swatches">
              {colors.map(([name, token]) => (
                <div key={name} className="col gap4">
                  <div className="swatch" style={{ background: `var(${token})` }} />
                  <span className="t-caption-strong">{name}</span>
                  <span className="t-caption muted">{rootStyle.getPropertyValue(token).trim().toUpperCase()}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="card pad col gap12">
        <h2 className="t-h2">Icons</h2>
        <div className="icon-grid">
          {ICON_NAMES.map((name) => (
            <div key={name} className="col gap4">
              <Icon name={name} size={20} />
              <span className="t-caption muted">{name}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="card pad col gap12">
        <h2 className="t-h2">Buttons</h2>
        <div className="row gap12 wrap-items">
          <button type="button" className="btn primary">
            <Icon name="send" /> Primary
          </button>
          <button type="button" className="btn secondary">
            Secondary
          </button>
          <button type="button" className="btn ghost">
            Ghost
          </button>
          <button type="button" className="btn danger-ghost">
            <Icon name="x" /> Remove
          </button>
          <button type="button" className="btn primary sm">
            Small
          </button>
          <button type="button" className="btn primary" disabled>
            Disabled
          </button>
          <button type="button" className="btn secondary" disabled>
            Disabled
          </button>
        </div>
      </section>

      <section className="card pad col gap12">
        <h2 className="t-h2">Request status treatments</h2>
        <div className="row gap12 wrap-items">
          {STATUSES.map((s) => (
            <StatusChip key={s} status={s} />
          ))}
          <FollowUpSentChip />
        </div>
        <div className="row gap16 wrap-items">
          {STATUSES.map((s, i) => (
            <PinBadge key={s} n={i + 1} status={s} inline />
          ))}
          <PinBadge n={6} inline focused />
          <ObservationMarker />
        </div>
        <h3 className="t-h3">Accents</h3>
        <div className="row gap12 wrap-items">
          <span className="wordmark">
            Near<span>By</span>
          </span>
          <span className="chip beige">
            <Icon name="star" size={13} /> Top pick for you
          </span>
          <Icon name="home" size={20} />
          <button type="button" className="btn sm pill slot toggled">
            Sat 14 · 10 AM <Icon name="check" size={14} />
          </button>
          <button type="button" className="linkish">
            Text link
          </button>
        </div>
        <div className="plan-cta row gap12">
          <div className="col gap8 grow">
            <div className="t-body-strong row gap4">
              <Icon name="pin" size={16} />
              Plan your tour on the floor plan
            </div>
            <button type="button" className="btn primary self-start">
              <Icon name="pin" /> Plan your tour
            </button>
          </div>
        </div>
        <h3 className="t-h3">Source labels</h3>
        <div className="row gap12 wrap-items">
          <SourceChip kind="listing" />
          <SourceChip kind="unchecked" />
          <SourceChip kind="checked" />
          <SourceChip kind="guide" />
          <SourceChip kind="not_asked" />
          <span className="chip live">LIVE</span>
          <span className="chip recorded">Recorded</span>
        </div>
        <h3 className="t-h3">Renter sticky note and guide annotation</h3>
        <div className="row top gap16 wrap-items">
          <div className="plan-note">
            <div className="t-caption-strong">3 · Kitchen · sink</div>
            Can you check the water pressure?
          </div>
          <span className="video-note static">
            <ObservationMarker />
            <span className="col">
              <span className="note-kicker">Added by Aisha · 00:15</span>
              Stacked washer and dryer in the closet
            </span>
          </span>
          <div className="bubble guide">
            <div className="t-caption-strong guide-ink">Aisha · 10:00 AM</div>
            <div className="t-body">Yes — mounted above the stove.</div>
          </div>
        </div>
      </section>

      <section className="card pad col gap12">
        <h2 className="t-h2">Review summary</h2>
        <div className="stat-tiles" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          <div className="stat-tile answered">
            <span className="row gap4 t-h2">
              <Icon name="check-circle" size={18} /> 2
            </span>
            <span className="t-caption-strong">Answered</span>
          </div>
          <div className="stat-tile couldnt_verify">
            <span className="row gap4 t-h2">
              <Icon name="alert" size={18} /> 1
            </span>
            <span className="t-caption-strong">Couldn’t verify</span>
          </div>
          <div className="stat-tile not_answered">
            <span className="row gap4 t-h2">
              <Icon name="help" size={18} /> 1
            </span>
            <span className="t-caption-strong">Not answered</span>
          </div>
        </div>
        <div className="col gap8 attention has-items">
          <div className="t-h3 row">
            <Icon name="alert" size={18} /> Needs attention · 1
          </div>
          <div className="attention-item row top">
            <PinBadge n={3} status="couldnt_verify" inline />
            <span className="grow">
              <span className="t-caption muted block">Kitchen · sink</span>
              <span className="t-body-strong block">Can you check the water pressure?</span>
            </span>
            <StatusChip status="couldnt_verify" />
          </div>
        </div>
      </section>
    </main>
      <DemoBar />
    </>
  );
}
