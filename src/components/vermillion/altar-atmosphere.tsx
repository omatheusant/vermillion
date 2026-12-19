import { getImageProps } from "next/image";
import type { CSSProperties } from "react";
import "./altar-atmosphere.css";

// O src de largura fixa do Next usa o candidato 2x (640 px).
function mobileTexture(src: string) {
  const { props } = getImageProps({ src, alt: "", width: 320, height: 186 });
  return `url("${props.src}")`;
}

const textures = {
  "--mobile-mist": mobileTexture("/dashboard/altar-mist.webp"),
  "--mobile-veil": mobileTexture("/dashboard/altar-veil.webp"),
} as CSSProperties;

export function AltarAtmosphere() {
  return (
    <div className="altar-atmosphere" aria-hidden="true">
      <div className="altar-mist" style={textures}>
        <span className="altar-haze-top" />
        <span className="altar-haze-edge" />
        <span className="altar-haze-left" />
        <span className="altar-haze-right" />
        <span className="altar-haze-base" />
      </div>
    </div>
  );
}
