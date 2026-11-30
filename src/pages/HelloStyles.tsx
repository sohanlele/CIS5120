import type { QuestionStatus } from "../state/types";
import {
  FollowUpSentChip,
  SourceChip,
  StatusChip,
} from "../components/StatusChip";
import { Icon } from "../components/Icon";
import { ICON_NAMES } from "../components/iconPaths";
import { ObservationMarker } from "../components/ObservationMarker";
import { PinBadge } from "../components/PinBadge";
import { TopNav } from "../components/TopNav";
import { DemoBar } from "../components/DemoControls";

// Assignment check: every text style, color and icon from the style guide, plus buttons and request statuses.

const TEXT_STYLES = [
  ["Display", "t-display", "Plus Jakarta Sans ExtraBold 34/42"],
  ["Heading 1", "t-h1", "Plus Jakarta Sans Bold 26/34"],
  ["Heading 2", "t-h2", "Plus Jakarta Sans Bold 20/28"],
  ["Heading 3", "t-h3", "Plus Jakarta Sans SemiBold 16/24"],
  ["Body L", "t-body-l", "Inter Regular 16/24"],
  ["Body", "t-body", "Inter Regular 14/21"],
  ["Body strong", "t-body-strong", "Inter SemiBold 14/21"],
  ["Label", "t-label", "Inter Medium 13/18"],
  ["Caption", "t-caption", "Inter Regular 12/16"],
  ["Caption strong", "t-caption-strong", "Inter SemiBold 12/16"],
];

const COLORS = [
  ["Background", "--bg"],
  ["Surface", "--surface"],
  ["Surface muted", "--surface-muted"],
  ["Border", "--border"],
  ["Border strong", "--border-strong"],
  ["Text primary", "--text-1"],
  ["Text secondary", "--text-2"],
  ["Text tertiary", "--text-3"],
  ["Teal 700", "--teal-700"],
  ["Teal 600", "--teal-600"],
  ["Teal 100", "--teal-100"],
  ["Teal 50", "--teal-50"],
  ["Sticky", "--sticky"],
  ["Sticky border", "--sticky-border"],
  ["Sticky ink", "--sticky-ink"],
  ["Amber 50", "--amber-50"],
  ["Amber 700", "--amber-700"],
  ["Rose 50", "--rose-50"],
  ["Rose 700", "--rose-700"],
  ["Slate 50", "--slate-50"],
  ["Slate 700", "--slate-700"],
  ["Map land", "--map-land"],
  ["Map water", "--map-water"],
  ["Map park", "--map-park"],
  ["Map road", "--map-road"],
];

const STATUSES: QuestionStatus[] = [
  "to_check",
  "checking",
  "answered",
  "couldnt_verify",
  "not_answered",
];

export function HelloStyles() {
  const rootStyle = getComputedStyle(document.documentElement);
  return (
    <>
      <TopNav />
      <main className="page col gap24">
        <div>
          <h1 className="t-h1">Hello styles</h1>
          <p className="t-body muted">
            Every style from the NearBy style guide (Figma “hi-fi iteration 3 -
            renter only” · Style guide frame).
          </p>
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

        <section className="card pad col gap12">
          <h2 className="t-h2">Colors</h2>
          <div className="swatches">
            {COLORS.map(([name, token]) => (
              <div key={name} className="col gap4">
                <div
                  className="swatch"
                  style={{ background: `var(${token})` }}
                />
                <span className="t-caption-strong">{name}</span>
                <span className="t-caption muted">
                  {rootStyle.getPropertyValue(token).trim().toUpperCase()}
                </span>
              </div>
            ))}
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
          <h3 className="t-h3">Sticky note</h3>
          <div className="plan-note">
            <div className="t-caption-strong">3 · Kitchen · sink</div>
            Can you check the water pressure?
          </div>
        </section>
      </main>
      <DemoBar />
    </>
  );
}
