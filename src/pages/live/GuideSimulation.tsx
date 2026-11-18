import { GUIDE, SAMPLE_GUIDE_EVENTS } from '../../data/sampleData';
import { roomName } from '../../data/floorPlan';
import { MOMENTS, nextTimeInRoom, type TourVideo } from '../../data/media';
import type { Action } from '../../state/reducer';
import type { Question, Tour } from '../../state/types';
import { DemoBar, DemoChip } from '../../components/DemoControls';

type Props = {
  tour: Tour;
  media: TourVideo;
  focus?: Question;
  hasObservation: boolean;
  currentRoom: string;
  time: number;
  seekForward: (t: number) => void;
  dispatch: (a: Action) => void;
  onFinish: () => void;
};

/**
 * Aisha's side of the tour, driven by demo chips. Every action targets the focused question;
 * only questions with a configured sample event ever get an answer.
 */
export function GuideSimulation({ tour, media, focus, hasObservation, currentRoom, time, seekForward, dispatch, onFinish }: Props) {
  const sample = focus?.sampleKey ? SAMPLE_GUIDE_EVENTS[focus.sampleKey] : undefined;

  const startChecking = () => {
    if (!focus) return;
    // she walks over: to the configured spot for sample questions, otherwise to the next time the camera is in that room
    const target = sample?.checkFrom ?? nextTimeInRoom(media, focus.roomId, time);
    if (target != null) seekForward(target);
    dispatch({ type: 'GUIDE_START_CHECKING', id: focus.id, tourTime: Math.max(time, target ?? 0) });
  };

  const respond = () => {
    if (!focus || !sample) return;
    seekForward(sample.moment.time);
    dispatch({ type: 'GUIDE_SEND_SAMPLE', id: focus.id, tourTime: Math.max(time, sample.moment.time) });
  };

  const addObservation = () => {
    if (currentRoom !== 'living') seekForward(MOMENTS.windowCrack.time);
    dispatch({ type: 'GUIDE_ADD_OBSERVATION', tourId: tour.id, tourTime: Math.max(time, MOMENTS.windowCrack.time) });
  };

  const checking = focus?.status === 'checking';
  return (
    <DemoBar>
      {focus?.status === 'to_check' && (
        <DemoChip onClick={startChecking}>
          Simulate {GUIDE.firstName} · she starts checking request {focus.pinNumber} ({focus.spotLabel ?? roomName(focus.roomId).toLowerCase()}) →
        </DemoChip>
      )}
      {checking && sample?.kind === 'answer' && <DemoChip onClick={respond}>Simulate {GUIDE.firstName} · she sends her answer →</DemoChip>}
      {checking && sample?.kind === 'couldnt_verify' && <DemoChip onClick={respond}>Simulate {GUIDE.firstName} · she can’t verify it →</DemoChip>}
      {checking && !sample && <span className="demo-note">PROTOTYPE · no sample answer is set up for request {focus.pinNumber}, so it stays “Checking”</span>}
      {!hasObservation && <DemoChip onClick={addObservation}>Simulate {GUIDE.firstName} · she adds an observation →</DemoChip>}
      <DemoChip onClick={onFinish}>Simulate · tour ends → recorded tour</DemoChip>
    </DemoBar>
  );
}
