import { useState } from "react";

export function Icon({ src, name }: { src: string; name: string }) {
  const [loaded, setLoaded] = useState("");
  const letter = Array.from(name.trim())[0]?.toUpperCase() || "软";
  return (
    <>
      {(!src || loaded !== src) && <span className="icon-fallback" aria-hidden="true">{letter}</span>}
      {src && <img key={src} src={src} alt="" width={32} height={32} loading="lazy" decoding="async"
        referrerPolicy="no-referrer" style={{ visibility: loaded === src ? "visible" : "hidden" }}
        onLoad={() => setLoaded(src)} onError={() => setLoaded("")} />}
    </>
  );
}
