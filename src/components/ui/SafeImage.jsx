"use client";

import { useEffect, useState } from "react";

/** Plain <img> with graceful fallback (used for user-supplied listing image URLs). */
export default function SafeImage({ src, alt = "", fallback = "/placeholder.svg", className = "", ...rest }) {
  const [current, setCurrent] = useState(src || fallback);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setCurrent(src || fallback);
    setFailed(false);
  }, [src, fallback]);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={current}
      alt={alt}
      loading="lazy"
      onError={() => {
        if (!failed) {
          setFailed(true);
          setCurrent(fallback);
        }
      }}
      className={className}
      {...rest}
    />
  );
}
