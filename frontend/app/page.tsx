import Link from "next/link";

const archive = "https://psitche.ac.in/AnnualEvents.php?title=ignitia&c=88";

export default function Home() {
  return (
    <div className="sheet">
      <a className="skip" href="#main">Skip to content</a>
      <header>
        <Link className="brand" href="/" aria-label="Ignitia home">Ignitia</Link>
        <nav aria-label="Main navigation">
          <a href="#programme">Programme</a>
          <a href={archive}>Past editions <span aria-hidden="true">↗</span></a>
        </nav>
      </header>
      <main id="main" tabIndex={-1}>
        <section className="spread" aria-labelledby="title">
          <div className="intro">
            <p className="imprint">PSIT Kanpur</p>
            <h1 id="title">Ignitia<br />Festival guide</h1>
            <a className="button" href="#programme">View programme <span aria-hidden="true">↓</span></a>
          </div>
          <div className="cover" aria-hidden="true"><span className="letter">Ig</span></div>
        </section>
        <section className="programme" id="programme" aria-labelledby="programme-heading">
          <h2 id="programme-heading">Programme</h2>
          <p>Festival dates, event listings and registration details are pending announcement.</p>
        </section>
      </main>
    </div>
  );
}
