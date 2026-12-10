export default function Background() {
  return (
    <article className="background-page" aria-label="Background">
      <div className="background-intro">
        <img className="mother-illustration" src="/background/mother.png" alt="Line drawing of a mother breastfeeding a baby beside her older child" />
        <div>
          <h1>“I need privacy. But I still need to see my child”</h1>
          <p>In the middle of a public park, a mother is constantly balancing the needs of her children with her own. While caring for her baby, she may need a moment of privacy, whether it is to breastfeed, comfort, rest, or simply feel less exposed in a space where people are passing by and watching. Yet, at the same time, she cannot completely withdraw. Her older children are still playing, moving, and exploring around her, and she needs to remain attentive to their presence. She wants to be close enough to respond when they call, to see where they are, and to feel reassured that they are safe. She is not asking to disappear from the public space; she is asking for the ability to control how much of herself is exposed while remaining connected to her children. Privacy, therefore, should not mean isolating herself, it should give her the freedom to care for herself and her baby while still watching, listening, and being present for the children she cares for.</p>
        </div>
      </div>
      <div className="background-columns">
        <section className="conflict-study" aria-labelledby="conflict-heading">
          <h2 id="conflict-heading">A conflicting situation, where</h2>
          <div className="diagram-scroll" role="region" aria-label="Privacy and visibility relationship diagram">
            <a className="diagram-image-link" href="/background/conflict.png" target="_blank" rel="noreferrer" aria-label="Open privacy and visibility diagram at full size"><img className="conflict-diagram" src="/background/conflict.png" alt="When a mother needs privacy to breastfeed: privacy increases, enclosure increases, visibility decreases. When she needs to see her child: visibility increases, openness increases, privacy decreases. Overlapping enclosure and visibility create privacy without isolation, balancing separation and retreat with visual access and supervision." /></a>
          </div>
          <p className="diagram-hint">Tap a diagram to view it full size.</p>
          <p className="sightline-question">Who can see whom, from where, at what height, and with what degree of visual privacy?</p>
          <a className="diagram-image-link" href="/background/sightlines.png" target="_blank" rel="noreferrer" aria-label="Open sightline diagram at full size"><img className="sightline-diagram" src="/background/sightlines.png" alt="Four landscape sections explore sightlines through tree canopies, over low planting, against dense shrubs, and above planting at an angle." /></a>
          <p className="study-statement">a computational exploration of safe public space for women and children</p>
          <p className="research-process">human need → spatial conflict → measurable relationship → spatial rule → multiple spatial &amp; geometry possibilities → evaluation</p>
        </section>
        <aside className="background-research">
          <section aria-labelledby="site-heading">
            <h2 id="site-heading">Site selection</h2>
            <img className="site-selection" src="/background/site.png" alt="RPTRA Pakis Raya site plan. Address: Jl. Kacang Polong 1 No. 12, RT.12/RW.7, Rawa Buaya, Cengkareng, West Jakarta, DKI Jakarta 11740. Approximately 1,582 square meters. Typical hours generally listed as 07:00–17:00 WIB. Facilities include a sports area, children's playground, jogging track, bleachers or tribune, and green space." />
          </section>
          <section className="literature" aria-labelledby="literature-heading">
            <h2 id="literature-heading">Literature study</h2>
            <div className="literature-item"><img src="/background/prospect.png" alt="An eye with open sightlines and a sheltered edge" /><p><strong>Prospect–Refuge</strong> Theory suggests that people prefer environments that balance the ability to observe their surroundings (prospect) with a sense of shelter and protection (refuge).</p></div>
            <div className="literature-item"><img src="/background/micro.png" alt="Three overlapping activity zones" /><p><strong>Micro-zoning</strong> divides public spaces into smaller, distinct zones based on activities, user needs, privacy, supervision, and environmental conditions while maintaining appropriate visual relationships between them.</p></div>
            <div className="literature-item"><img src="/background/kinetic.png" alt="Kinetic screen shown closed, half extended, and fully extended" /><p><strong>Kinetic</strong> architecture enables dynamic control over visibility, visual exposure, and spatial privacy rather than relying on fixed spatial boundaries.</p></div>
          </section>
        </aside>
      </div>
    </article>
  );
}
