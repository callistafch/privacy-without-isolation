const asset = (name: string) => '/strategy/' + name + '.png';

export default function Strategy() {
  return (
    <article className="strategy-page" aria-labelledby="strategies-title">
      <h1 id="strategies-title">Strategies</h1>
      <div className="strategy-principles">
        <section>
          <img src={asset('spatial')} alt="Eye height, tree canopy, spatial elevation, distance, and seated viewing position studies" />
          <p>By considering eye height, spatial elevation, distance, orientation, viewing angles, and visual permeability, the design establishes selective visual connections that allow mothers to supervise their children while maintaining privacy from the surrounding public.</p>
        </section>
        <section>
          <img src={asset('vision')} alt="Horizontal and vertical human fields of vision, showing horizon, peripheral perception, binocular vision, and lines of sight" />
          <p>Considering the natural horizontal and vertical fields of human vision informs spatial arrangements that allow mothers to comfortably supervise their children without excessive physical adjustment.</p>
        </section>
        <section>
          <img src={asset('screen')} alt="Three configurations of a kinetic lattice screen, from compressed to extended" />
          <p>A kinetic screen creates an adjustable visual boundary, allowing mothers to control their privacy according to changing spatial needs while maintaining essential visual connections.</p>
        </section>
      </div>
      <p className="diagram-hint">Tap a detailed diagram to view it full size.</p>
      <div className="strategy-studies">
        <section className="site-scenarios" aria-labelledby="scenario-title">
          <h2 id="scenario-title">Site scenario</h2>
          <h3>1 : Placement in a Flexible, Spacious Area</h3>
          <img src={asset('flexible')} alt="Flexible site scenario: a spacious boundary and a section with shade, elevated platform, spatial buffers, and selective sightlines that limit public visibility while allowing supervision of children" />
          <h3>2 : Placement in a Space-Constrained Area</h3>
          <img src={asset('constrained')} alt="Space-constrained site scenario: a smaller boundary and a sheltered section using a kinetic screen, partially permeable woven panel, and buffer to maintain visual comfort" />
        </section>
        <section className="approach-platform" aria-labelledby="platform-title">
          <h2 id="platform-title">Approach strategy 1 : elevated platform, distance, spatial buffer</h2>
          <div className="strategy-diagram-scroll" role="region" aria-label="Elevated platform design studies">
            <a className="diagram-image-link" href={asset('iterations')} target="_blank" rel="noreferrer" aria-label="Open iterations diagram at full size"><img className="iteration-diagram" src={asset('iterations')} alt="Six design stages: site sampling, visibility analysis, privacy zone, visual comfort, playground position, and playground design iteration" /></a>
            <a className="diagram-image-link" href={asset('platform')} target="_blank" rel="noreferrer" aria-label="Open platform diagram at full size"><img className="platform-diagram" src={asset('platform')} alt="Elevated timber pavilion section showing visual comfort rays, a privacy buffer around the mother, the raised platform, and a buffer separating the playground" /></a>
          </div>
        </section>
        <section className="approach-screen" aria-labelledby="screen-title">
          <h2 id="screen-title">Approach strategy 2 : perforated surface, spatial buffer, kinetic screen</h2>
          <div className="strategy-diagram-scroll" role="region" aria-label="Perforated surface and kinetic screen studies">
            <a className="diagram-image-link" href={asset('perforated')} target="_blank" rel="noreferrer" aria-label="Open perforated diagram at full size"><img src={asset('perforated')} alt="Kinetic screen moves vertically. A woven panel has gradually increasing spacing towards the top, offering partial visual permeability. Pavilion sections show peripheral views, visual comfort, and a spatial buffer, alongside a three-dimensional visibility analysis." /></a>
          </div>
        </section>
        <section className="strategy-results" aria-label="Playground design simulations">
          <p>The playground design was developed through iterative simulations to optimize mothers’ visual comfort, enabling them to rest and care for their babies while maintaining a clear view of their other children at play.</p>
          <div className="strategy-result-images">
            <img src={asset('simulation-platform')} alt="Elevated platform simulations: view through the timber screen, aerial park arrangement, and three-dimensional sightline analysis" />
            <img src={asset('simulation-screen')} alt="Kinetic screen simulations showing outward visibility and the relationship between the nursing pavilion and playground" />
          </div>
        </section>
      </div>
    </article>
  );
}
