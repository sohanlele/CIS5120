export function MediaError({ src }: { src: string }) {
  return (
    <div className="stage-overlay error" role="alert">
      <div>
        <div className="t-h3">Tour video couldn’t be loaded</div>
        <div className="t-caption">Missing or unreadable media file: {src}</div>
      </div>
    </div>
  );
}
