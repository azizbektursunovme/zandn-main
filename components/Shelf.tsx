/** A glass shelf with the light under it. `moves` marks its layers for the camera. */
export function Shelf({ moves }: { moves?: boolean }) {
  return (
    <>
      <span className="glow" data-part={moves ? 'glow' : undefined} />
      <span className="shelf" data-part={moves ? 'shelf' : undefined}><i className="shelf__lit" /></span>
    </>
  );
}
