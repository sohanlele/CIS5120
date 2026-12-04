import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { GUIDE } from '../../data/sampleData';
import { locateOnPlan, roomAnchor } from '../../data/floorPlan';
import { VIDEOS, shotAt } from '../../data/media';
import { clickToVideoPoint, useMediaState } from '../../hooks/useVideo';
import { useStore } from '../../state/useStore';
import { observationsForTour, questionsForTour } from '../../state/selectors';
import type { Evidence, Observation, Point, Question } from '../../state/types';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Icon } from '../../components/Icon';
import { Lightbox } from '../../components/Lightbox';
import { Redirect } from '../../components/Redirect';
import { NotFound } from '../NotFound';
import { GuideSimulation } from './GuideSimulation';
import { LiveHeader } from './LiveHeader';
import { LivePanel, type Panel } from './LivePanel';
import { LiveSidebar } from './LiveSidebar';
import { LiveStage, type Pointer } from './LiveStage';
import { useAnswerNotice, useLiveFeed } from './useLiveFeed';

export function LivePage() {
  const { tourId = '' } = useParams();
  const { state, dispatch } = useStore();
  const navigate = useNavigate();
  const tour = state.tours[tourId];
  const media = tour?.mediaId ? VIDEOS[tour.mediaId] : undefined;

  const videoRef = useRef<HTMLVideoElement>(null);
  const { time, error, ended, paused } = useMediaState(videoRef);
  const { autoplayBlocked, join, seekForward } = useLiveFeed(videoRef, tour, time, dispatch);
  const questions = tour ? questionsForTour(state, tour.id) : [];
  const { noticeId, clearNotice } = useAnswerNotice(questions);

  const [panel, setPanel] = useState<Panel>({ kind: 'direct' });
  const [pointer, setPointer] = useState<Pointer | null>(null);
  const [spot, setSpot] = useState<Point | null>(null);
  const [planHint, setPlanHint] = useState<string | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [openEvidence, setOpenEvidence] = useState<Evidence | null>(null);
  // The feed holds on the frame while a "look here" pointer is up (and while a question is written
  // from it), so the pointer stays on what was pointed at. It resumes only if it was playing.
  const resumeAfterPointer = useRef(false);

  if (!tour || !media) return <NotFound />;
  if (tour.stage === 'planning') return <Redirect to={`/tours/${tour.id}/plan`} />;
  if (tour.stage === 'requested') return <Redirect to={`/tours/${tour.id}/requested`} />;
  if (tour.stage === 'completed') return <Redirect to={`/tours/${tour.id}/review`} />;
  if (tour.stage === 'ended_early') return <Redirect to={`/tours/${tour.id}/ended`} />;

  const observations = observationsForTour(state, tour.id);
  const currentRoom = shotAt(media, time).roomId;
  const focus = tour.focusQuestionId ? state.questions[tour.focusQuestionId] : undefined;
  const composing = panel.kind === 'compose';
  // A question from the video is placed in the room the video showed at the pointer's moment;
  // clicking the plan is optional and only sets a more exact spot.
  const videoRoom = pointer ? shotAt(media, pointer.time).roomId : null;
  const videoAnchor = videoRoom ? roomAnchor(videoRoom, media.layoutId) : null;
  const spotLocation = spot ? locateOnPlan(spot, media.layoutId) : videoRoom && videoAnchor ? { roomId: videoRoom, spotLabel: null } : null;

  const pointAt = (e: React.MouseEvent) => {
    const v = videoRef.current;
    if (!v || composing) return; // keep the composer where it is while typing
    const point = clickToVideoPoint(v, e.clientX, e.clientY);
    if (!point) return; // clicked the letterbox
    if (!pointer) {
      resumeAfterPointer.current = !v.paused && !v.ended;
      v.pause();
    }
    setPointer({ point, time: v.currentTime });
    setSpot(null);
    setPanel({ kind: 'pointer', roomId: currentRoom });
  };

  const dismissPointer = () => {
    resumeFeed();
    setPlanHint(null);
    setPointer(null);
    setSpot(null);
    setPanel({ kind: 'direct' });
  };

  const pickSpot = (p: Point) => {
    if (!composing) {
      setPlanHint(`Select a numbered pin to ask ${GUIDE.firstName} to focus there.`);
      return;
    }
    if (!locateOnPlan(p, media.layoutId)) {
      setPlanHint('That spot is outside the apartment — click inside a room, or just outside the front door for the building hallway.');
      return;
    }
    setPlanHint(null);
    setSpot(p);
  };

  const focusOn = (q: Question) => dispatch({ type: 'FOCUS_QUESTION', id: q.id, tourTime: time });

  // Selecting an open request asks Aisha to focus on it; it doesn't mark it checked.
  const openQuestion = (q: Question) => {
    setPlanHint(null);
    if (pointer) resumeFeed();
    setPointer(null);
    setSpot(null);
    if ((q.status === 'to_check' || q.status === 'checking') && tour.focusQuestionId !== q.id) focusOn(q);
    setPanel({ kind: 'question', questionId: q.id });
  };

  const openObservation = (o: Observation) => setPanel({ kind: 'observation', observationId: o.id });

  function resumeFeed() {
    if (resumeAfterPointer.current) void videoRef.current?.play().catch(() => {});
    resumeAfterPointer.current = false;
  }

  const saveQuestion = (text: string) => {
    const plan = spot ?? videoAnchor;
    if (!pointer || !plan) return;
    resumeFeed();
    dispatch({ type: 'ADD_QUESTION', tourId: tour.id, text, plan, source: 'live', video: pointer, room: spot ? undefined : (videoRoom ?? undefined) });
    setPlanHint(null);
    setPanel({ kind: 'saved', pinNumber: tour.nextPinNumber });
    setPointer(null);
    setSpot(null);
  };

  const finishTour = () => {
    dispatch({ type: 'FINISH_TOUR', tourId: tour.id, duration: media.duration });
    navigate(`/tours/${tour.id}/review`);
  };

  const endEarly = () => {
    // tenths of a second (the seek bar's step), rounded up: with a 34 s clip, rounding down to whole
    // seconds could cut off an answer that had just arrived
    const t = videoRef.current?.currentTime ?? time;
    dispatch({ type: 'END_TOUR_EARLY', tourId: tour.id, tourTime: Math.min(Math.ceil(t * 10) / 10, media.duration) });
    navigate(`/tours/${tour.id}/ended`);
  };

  return (
    <>
      <LiveHeader tour={tour} media={media} time={time} onLeave={() => setConfirmLeave(true)} />

      <main className="live-grid">
        <div className="col gap12 min0">
          <LiveStage
            videoRef={videoRef}
            media={media}
            time={time}
            playback={{ error, ended, showJoin: autoplayBlocked || (paused && !ended && !error && time === 0), onJoin: join }}
            currentRoom={currentRoom}
            questions={questions}
            observations={observations}
            focus={focus}
            pointer={pointer}
            composer={{ open: composing, location: spotLocation, exact: !!spot, nextPin: tour.nextPinNumber }}
            onVideoClick={pointAt}
            onDismissPointer={dismissPointer}
            onStartCompose={() => {
              setPlanHint(null);
              setPanel({ kind: 'compose' });
            }}
            onSaveQuestion={saveQuestion}
            onCancelCompose={() => {
              // back to the pointer: the feed stays held until the pointer is dismissed
              setPlanHint(null);
              setSpot(null);
              setPanel({ kind: 'pointer', roomId: currentRoom });
            }}
            onOpenQuestion={openQuestion}
            onOpenObservation={openObservation}
          />

          <div className="card tight row gap12">
            <CallControls videoRef={videoRef} hasAudio={media.hasAudio} />
            <span className="t-caption muted grow center">Click the video to point · select a pin to ask {GUIDE.firstName} to focus there</span>
            <button type="button" className="btn secondary sm pill" onClick={() => navigate('/messages')}>
              <Icon name="message" size={14} /> Chat
            </button>
          </div>

          <LivePanel
            panel={panel}
            questions={questions}
            time={time}
            noticeId={noticeId}
            onOpenNotice={() => {
              if (noticeId) setPanel({ kind: 'question', questionId: noticeId });
              clearNotice();
            }}
            onDismissNotice={clearNotice}
            onClose={() => setPanel({ kind: 'direct' })}
            onFocus={focusOn}
            onCancelFocus={() => dispatch({ type: 'CANCEL_FOCUS', tourId: tour.id })}
            onOpenEvidence={setOpenEvidence}
          />
        </div>

        <LiveSidebar
          tour={tour}
          questions={questions}
          observations={observations}
          currentRoom={currentRoom}
          activeQuestionId={panel.kind === 'question' ? panel.questionId : null}
          picking={{ active: composing, spot: spot ?? videoAnchor, exact: !!spot, roomId: videoRoom }}
          hint={planHint}
          onPlanClick={pickSpot}
          onSelect={openQuestion}
          onOpenObservation={openObservation}
        />
      </main>

      <GuideSimulation
        tour={tour}
        media={media}
        focus={focus}
        hasObservation={observations.length > 0}
        currentRoom={currentRoom}
        time={time}
        seekForward={seekForward}
        dispatch={dispatch}
        onFinish={finishTour}
      />

      {confirmLeave && (
        <ConfirmDialog
          title="End the live tour?"
          body={`${GUIDE.firstName} will stop the call and recording. Requests she hasn’t checked stay on your plan as “Not answered” — nothing is marked complete.`}
          cancelLabel="Keep touring"
          confirmLabel="End tour"
          onCancel={() => setConfirmLeave(false)}
          onConfirm={endEarly}
        />
      )}
      {openEvidence && <Lightbox evidence={openEvidence} onClose={() => setOpenEvidence(null)} />}
    </>
  );
}

/**
 * Call controls from the Figma frame. Audio really mutes/unmutes the tour video (the feed starts
 * muted so it can autoplay). The mic is simulated: there is no call, so no microphone is ever requested.
 */
function CallControls({ videoRef, hasAudio }: { videoRef: React.RefObject<HTMLVideoElement | null>; hasAudio: boolean }) {
  const [micOn, setMicOn] = useState(true);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const sync = () => setMuted(v.muted);
    sync();
    v.addEventListener('volumechange', sync);
    return () => v.removeEventListener('volumechange', sync);
  }, [videoRef]);

  const toggleAudio = () => {
    const v = videoRef.current;
    if (v) v.muted = !v.muted;
  };

  return (
    <>
      <button
        type="button"
        className="btn soft sm pill"
        aria-pressed={micOn}
        title="Simulated for this prototype — no microphone is used"
        aria-description="Simulated: this prototype has no real call, so your microphone is never used."
        onClick={() => setMicOn(!micOn)}
      >
        <Icon name="volume" size={14} /> {micOn ? 'Mic on' : 'Mic off'}
      </button>
      <button
        type="button"
        className="btn soft sm pill"
        aria-pressed={!muted}
        title={hasAudio ? (muted ? 'Turn on the tour video’s sound' : 'Mute the tour video') : 'This prerecorded walkthrough has no sound'}
        aria-description={hasAudio ? undefined : 'The prerecorded walkthrough has no audio track, so turning audio on plays nothing.'}
        onClick={toggleAudio}
        data-testid="audio-toggle"
      >
        <Icon name="volume" size={14} /> {muted ? 'Audio off' : 'Audio on'}
      </button>
    </>
  );
}
