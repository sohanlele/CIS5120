import { Link } from 'react-router-dom';
import { APARTMENTS, GUIDE, type ApartmentId } from '../../data/sampleData';
import { useStore } from '../../state/useStore';
import { compareRows, recordedLabel, type CompareCell } from '../../state/selectors';
import { DemoBar } from '../../components/DemoControls';
import { Icon } from '../../components/Icon';
import { SourceChip } from '../../components/StatusChip';
import { BackLink, TopNav } from '../../components/TopNav';
import { NotFound } from '../NotFound';
import { compareBackLink } from './backLink';

function SourceLabel({ source }: { source: CompareCell['source'] }) {
  switch (source) {
    case 'listing':
      return <SourceChip kind="listing" label="Listing" />;
    case 'checked':
      return <SourceChip kind="checked" label={`Checked by ${GUIDE.firstName}`} />;
    case 'not_asked':
      return <SourceChip kind="not_asked" />;
    case 'observation':
      return <SourceChip kind="guide" />;
    case 'couldnt_verify':
      return (
        <span className="chip couldnt_verify">
          <Icon name="alert" size={13} /> Couldn’t verify
        </span>
      );
    case 'not_answered':
      return (
        <span className="chip not_answered">
          <Icon name="help" size={13} /> Not answered
        </span>
      );
    case 'open':
      return (
        <span className="chip to_check">
          <Icon name="help" size={13} /> Not checked yet
        </span>
      );
    default:
      return null;
  }
}

function Cell({ cell }: { cell: CompareCell }) {
  return (
    <div className="col gap4">
      <span className="t-body wrap">{cell.text}</span>
      {cell.reason && <span className="t-caption muted wrap">Reason: {cell.reason}</span>}
      <div className="row wrap-items">
        <SourceLabel source={cell.source} />
        {cell.evidence && (
          <Link to={cell.evidence.to} className="linkish t-caption">
            <Icon name={cell.evidence.kind === 'moment' ? 'play' : 'file'} size={12} /> {cell.evidence.label}
          </Link>
        )}
        {cell.followUpSent && (
          <span className="chip followup">
            <Icon name="clock" size={13} /> Follow-up sent · waiting for {GUIDE.firstName}
          </span>
        )}
      </div>
    </div>
  );
}

/** Figma C2 — the two selected tours side by side. No ranking. */
export function CompareTable() {
  const { state } = useStore();
  const ids = state.compareSelection.filter((id) => state.tours[id]?.stage === 'completed');
  if (ids.length !== 2) {
    return <NotFound title="Pick two finished tours first" message="The comparison needs exactly two completed tours." linkTo="/compare" linkLabel="Choose tours" />;
  }
  const tours = ids.map((id) => state.tours[id]);
  const rows = compareRows(state, ids);
  const back = compareBackLink(state);

  return (
    <>
      <TopNav active="tours" />
      <main className="page">
        <div className="page-head">
          <BackLink to={back.to}>{back.label}</BackLink>
          <div className="grow">
            <h1 className="t-h1">Compare tours</h1>
            <p className="t-body muted">
              Side by side. “Listing” comes from the sample listing; “Checked by {GUIDE.firstName}” was verified on the tour. If something wasn’t asked, it says so.
            </p>
          </div>
          <Link to="/compare" className="btn ghost">
            Change tours
          </Link>
        </div>

        <div className="card compare">
          <table data-testid="compare-table">
            <colgroup>
              <col className="label-col" />
              <col />
              <col />
            </colgroup>
            <thead>
              <tr>
                <th className="t-caption muted">Tour</th>
                {tours.map((tour) => (
                  <th key={tour.id}>
                    <div className="t-h3">{APARTMENTS[tour.apartmentId as ApartmentId].compareTitle}</div>
                    <div className="t-caption muted">
                      {recordedLabel(tour)} · with {GUIDE.name}
                      {tour.isSample && ' · sample tour (photos only, no video)'}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.key} data-testid={`row-${row.key}`}>
                  <th className="t-body-strong">{row.label}</th>
                  {row.cells.map((cells, i) => (
                    <td key={i}>
                      <div className="col gap12">
                        {cells.map((cell, j) => (
                          <Cell key={j} cell={cell} />
                        ))}
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="t-caption muted row" style={{ marginTop: 12 }}>
          <Icon name="info" size={13} /> Sample information from each tour. No ranking or recommendations — compare and decide yourself.
        </p>
      </main>
      <DemoBar />
    </>
  );
}
