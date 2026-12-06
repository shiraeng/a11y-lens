export function ScoreExplainer() {
  return (
    <details className="how-score">
      <summary>How is this score calculated?</summary>
      <p>
        Each problem type costs points by severity – critical 10, serious 6, moderate 3, minor 1 – and costs more when it affects more elements.
        The total is turned into a score from 0 to 100, so the first problems hurt the most.
      </p>
      <p>
        Elements that belong to third-party widgets such as maps, chat bubbles, cookie banners and video embeds count at <strong>30%</strong> of
        a normal element, because you usually cannot fix them yourself. They are still listed, and you can hide them with “Hide third-party”.
      </p>
    </details>
  );
}
