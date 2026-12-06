/** A grey outline of a web page with a scanning line sweeping over it. Purely decorative. */
export function ScanSkeleton() {
  return (
    <div className="skeleton" aria-hidden="true">
      <div className="sk-nav">
        <i />
        <i />
        <i />
      </div>
      <div className="sk-hero">
        <div className="sk-img" />
        <div className="sk-lines">
          <b />
          <b />
          <b />
        </div>
      </div>
      <div className="sk-cards">
        <div />
        <div />
        <div />
      </div>
      <div className="sk-lines wide">
        <b />
        <b />
      </div>
      <div className="sk-sweep" />
    </div>
  );
}
