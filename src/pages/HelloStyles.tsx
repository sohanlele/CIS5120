import { useState } from 'react';
import type { QuestionStatus } from '../state/types';
import { FollowUpSentChip, SourceChip, StatusChip } from '../components/StatusChip';
import { Icon } from '../components/Icon';
import { ICON_NAMES } from '../components/iconPaths';
import { ObservationMarker } from '../components/ObservationMarker';
import { PinBadge } from '../components/PinBadge';
import { Logo, TopNav } from '../components/TopNav';
import { DemoBar } from '../components/DemoControls';

// Assignment check and the team's style guide (Figma "style guide" frame): every colour, text style, button,
// label and icon, shown with the real classes the app uses.

const TEXT_STYLES = [
  ['Page title', 't-h1', 'DM Sans SemiBold 27/34, −2%'],
  ['Section heading', 't-h2', 'DM Sans SemiBold 24/30, −2%'],
  ['Subheading', 't-h3', 'DM Sans SemiBold 16/24'],
  ['Body L', 't-body-l', 'DM Sans Regular 16/24'],
  ['Body', 't-body', 'DM Sans Regular 14/21'],
  ['Body strong', 't-body-strong', 'DM Sans SemiBold 14/21'],
  ['Label', 't-label', 'DM Sans Medium 13/18'],
  ['Caption', 't-caption', 'DM Sans Regular 12/16'],
  ['Caption strong', 't-caption-strong', 'DM Sans SemiBold 12/16'],
];

type Swatch = [name: string, use: string, token: string];

const COLOR_GROUPS: [string, Swatch[]][] = [
  [
    'Mono · every surface and all text',
    [
      ['Mono 1', 'Page background', '--mono-1'],
      ['Mono 2', 'Hover', '--mono-2'],
      ['Mono 3', 'Button / card grey, borders', '--mono-3'],
      ['Mono 4', 'Secondary text, button hover', '--mono-4'],
      ['Mono 5 · ink', 'Text and primary buttons, in place of black', '--mono-5'],
      ['White', 'Component cards', '--surface'],
    ],
  ],
  [
    'Sticky · renter questions only',
    [
      ['Highlight sticky', 'Answers inside a note, hints', '--sticky-light'],
      ['Main sticky', 'Sticky notes, pins, composers', '--sticky'],
      ['Highlight yellow', '“Top pick”, the focused pin', '--sticky-strong'],
    ],
  ],
  [
    'Accents · status and brand',
    [
      ['Sky', 'Highlight and emphasis: the selected nav section, “By” in the logo; status: pending', '--sky'],
      ['Ketchup', 'Status: urgent; errors, LIVE', '--ketchup'],
      ['Olive', 'Status: answered / completed', '--olive'],
      ['Chestnut', 'Main dark colour: the line under the navbar, “Near” in the logo', '--chestnut'],
    ],
  ],
  [
    'Supporting shades · for text and tints that must stay readable',
    [
      ['Sky text', 'Sky text and icons on white (5.7:1)', '--highlight-ink'],
      ['Sky tint', 'Selected and emphasis backgrounds', '--highlight-50'],
      ['Ketchup deep', 'Error text, filled urgent labels (white 5.1:1)', '--danger'],
      ['Ketchup tint', 'Needs attention, error backgrounds', '--danger-50'],
      ['Olive text', 'Olive text and icons', '--olive-ink'],
      ['Olive tint', 'Answered notices', '--olive-50'],
    ],
  ],
];

const LIGHT = new Set(['--mono-1', '--mono-2', '--surface', '--highlight-50', '--danger-50', '--olive-50', '--sticky-light']);

const STATUSES: QuestionStatus[] = ['to_check', 'checking', 'answered', 'couldnt_verify', 'not_answered'];

export function HelloStyles() {
  const rootStyle = getComputedStyle(document.documentElement);
  const [split, setSplit] = useState<'pin' | 'room'>('pin');
  return (
    <>
      <TopNav />
      <main className="page col gap20">
        <div className="col gap4">
          <h1 className="t-h1">Hello styles</h1>
          <p className="t-body muted">
            NearBy’s style guide: mono greys for every surface, white component cards, a page-coloured navbar over a
            chestnut line (sky under the selected section), sky for highlights, and sky · ketchup · olive for pending · urgent · answered. DM Sans throughout. 1px strokes, 14px
            button radius, circular labels, no drop shadows.
          </p>
        </div>

        <section className="card pad col gap16">
          <h2 className="t-h2">Logo</h2>
          <div className="row gap24 wrap-items">
            <Logo size={64} />
            <Logo />
          </div>
          <p className="t-caption muted">
            DM Sans Black. “Near” in chestnut, “B” in sky, and a sky “y” whose tail underlines the B. Shown at 64px and at
            the navbar’s 28px.
          </p>
        </section>

        <section className="card pad col gap20">
          <h2 className="t-h2">Colors</h2>
          {COLOR_GROUPS.map(([group, colors]) => (
            <div key={group} className="col gap12">
              <h3 className="t-h3">{group}</h3>
              <div className="swatches">
                {colors.map(([name, use, token]) => (
                  <div key={token} className="col gap4">
                    <div className={`swatch ${LIGHT.has(token) ? 'edge' : ''}`} style={{ background: `var(${token})` }} />
                    <span className="t-caption-strong">{name}</span>
                    <span className="t-caption muted">{use}</span>
                    <span className="t-caption muted">{rootStyle.getPropertyValue(token).trim().toUpperCase()}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>

        <div className="sg-grid">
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
            <h2 className="t-h2">Buttons</h2>
            <div className="col gap8">
              <span className="t-caption sg-label">Regular</span>
              <button type="button" className="btn primary sg-btn">
                Send marked plan to Aisha
              </button>
            </div>
            <div className="col gap8">
              <span className="t-caption sg-label">Hover / click</span>
              <button type="button" className="btn primary sg-btn" style={{ background: 'var(--action-hover)', borderColor: 'var(--action-hover)' }}>
                Send marked plan to Aisha
              </button>
            </div>
            <div className="col gap8">
              <span className="t-caption sg-label">Border only</span>
              <button type="button" className="btn secondary sg-btn">
                Message Aisha
              </button>
            </div>
            <div className="col gap8">
              <span className="t-caption sg-label">Everyday sizes and kinds</span>
              <div className="row gap12 wrap-items">
                <button type="button" className="btn primary">
                  <Icon name="send" /> Primary
                </button>
                <button type="button" className="btn secondary">
                  Secondary
                </button>
                <button type="button" className="btn soft">
                  Soft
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
            </div>
            <div className="col gap8">
              <span className="t-caption sg-label">Toggle</span>
              <div className="segmented" role="group" aria-label="Example toggle" style={{ maxWidth: 354 }}>
                <button type="button" aria-pressed={split === 'pin'} onClick={() => setSplit('pin')}>
                  By pin
                </button>
                <button type="button" aria-pressed={split === 'room'} onClick={() => setSplit('room')}>
                  By room
                </button>
              </div>
            </div>
            <div className="col gap8">
              <span className="t-caption sg-label">Selected (sky highlight)</span>
              <div className="row gap8 wrap-items">
                <button type="button" className="btn sm pill slot secondary">
                  Thu 12 · 4 PM
                </button>
                <button type="button" className="btn sm pill slot toggled">
                  Sat 14 · 10 AM <Icon name="check" size={14} />
                </button>
              </div>
            </div>
            <p className="t-caption muted">
              All strokes are 1px (icons keep their own outline). Buttons and inputs use a 14px radius; cards 20px; sticky
              notes 10px. No drop shadows anywhere.
            </p>
          </section>
        </div>

        <section className="card pad col gap16">
          <h2 className="t-h2">Request status treatments</h2>
          <div className="row gap16 wrap-items">
            <span className="row gap4 t-caption">
              <span className="status-dot" /> Sky · pending
            </span>
            <span className="row gap4 t-caption">
              <span className="status-dot not_answered" /> Ketchup · urgent
            </span>
            <span className="row gap4 t-caption">
              <span className="status-dot answered" /> Olive · answered
            </span>
          </div>
          <h3 className="t-h3">Status labels</h3>
          <div className="row gap12 wrap-items">
            {STATUSES.map((s) => (
              <StatusChip key={s} status={s} />
            ))}
            <FollowUpSentChip />
          </div>
          <h3 className="t-h3">Sticky note labels · circular</h3>
          <div className="row gap20 wrap-items">
            {STATUSES.map((s, i) => (
              <PinBadge key={s} n={i + 1} status={s} inline />
            ))}
            <PinBadge n={6} inline focused />
            <PinBadge n={7} inline selected />
            <PinBadge n={8} inline draft />
            <ObservationMarker />
            <span className="pin inline sg-pin-lg">1</span>
          </div>
          <h3 className="t-h3">Source and tour labels</h3>
          <div className="row gap12 wrap-items">
            <SourceChip kind="listing" />
            <SourceChip kind="unchecked" />
            <SourceChip kind="checked" />
            <SourceChip kind="guide" />
            <SourceChip kind="not_asked" />
            <span className="chip emphasis">
              <Icon name="star" size={13} /> Top pick for you
            </span>
            <span className="chip live">LIVE</span>
            <span className="chip recorded">Recorded</span>
          </div>
        </section>

        <section className="card pad col gap16">
          <h2 className="t-h2">Sticky notes and annotations</h2>
          <div className="row top gap20 wrap-items">
            <div className="col gap8">
              <span className="t-caption sg-label">Renter sticky · urgent</span>
              <div className="sg-sticky">
                <div className="row between">
                  <span className="kicker">Living room · #2</span>
                  <span className="status-dot not_answered" title="Urgent" />
                </div>
                <span className="t-body">How big are the windows in the living room? Do they open fully?</span>
              </div>
            </div>
            <div className="col gap8">
              <span className="t-caption sg-label">Renter sticky · answered</span>
              <div className="sg-sticky">
                <div className="row between">
                  <span className="kicker">Kitchen · #3</span>
                  <span className="status-dot answered" title="Answered" />
                </div>
                <span className="t-body">Is there a microwave above the stove?</span>
                <div className="answer col gap4">
                  <span className="t-body">Yes — mounted above the stove, works fine.</span>
                  <span className="kicker">Aisha · 10:04 AM</span>
                </div>
              </div>
            </div>
            <div className="col gap8">
              <span className="t-caption sg-label">On the floor plan and video</span>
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
          </div>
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
          <h2 className="t-h2">In context</h2>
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
