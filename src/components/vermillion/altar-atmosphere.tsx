import "./altar-atmosphere.css";

export function AltarAtmosphere() {
  return (
    <div className="altar-atmosphere" aria-hidden="true">
      <div className="altar-mist">
        <span className="altar-haze-top" />
        <span className="altar-haze-edge" />
        <span className="altar-haze-left" />
        <span className="altar-haze-right" />
        <span className="altar-haze-base" />
      </div>
    </div>
  );
}
