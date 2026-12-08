import Link from "next/link";

const archive = "https://psitche.ac.in/AnnualEvents.php?title=ignitia&c=88";
const programme = [
  ["Event listings", "Event names, rules and fees will appear here when the programme is released."],
  ["Festival schedule", "Dates, session times and venues are awaiting confirmation."],
  ["Registration", "Registration has yet to open. Booking details will accompany the published events."],
];

export default function Home() {
  return (
    <div className="sheet">
      <a className="skip" href="#main">Skip to content</a>
      <header>
        <Link className="brand" href="/" aria-label="Ignitia home"><span className="mark" aria-hidden="true">i</span>Ignitia</Link>
        <nav aria-label="Main navigation"><a href="#programme">Programme</a><a href={archive}>Past editions <span aria-hidden="true">↗</span></a></nav>
      </header>
      <main id="main">
        <section className="spread" aria-labelledby="title">
          <div className="intro">
            <p className="imprint">PSIT <span>/</span> Kanpur</p>
            <h1 id="title">The <em>Ignitia</em><br/>festival guide.</h1>
            <p className="lede">Explore the programme, plan your visit and look back at past editions of Ignitia.</p>
            <a className="button" href="#programme">View programme <span aria-hidden="true">↓</span></a>
          </div>
          <div className="cover" aria-hidden="true">
            <div className="cover-top">IGNITIA <span>PSIT · KANPUR</span></div>
            <div className="letter">Ig</div>
            <div className="cover-foot">Festival programme</div>
          </div>
        </section>
        <section id="programme" aria-labelledby="programme-heading">
          <div className="section-head"><h2 id="programme-heading">Programme</h2><span className="status">Awaiting announcement</span></div>
          {programme.map(([title, detail]) => <details key={title}><summary>{title}<span className="toggle" aria-hidden="true"/></summary><p>{detail}</p></details>)}
        </section>
      </main>
      <footer><span>Ignitia · PSIT Kanpur</span><a href={archive}>Festival archive ↗</a></footer>
    </div>
  );
}
