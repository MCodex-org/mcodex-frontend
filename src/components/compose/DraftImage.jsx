import { mediaUrl } from "@/lib/media";
import { useEffect, useRef } from "react";

export function DraftImage({ file, className, decorative = false }) {
  const image = useRef(null);
  useEffect(() => {
    if (file.stored) {
      image.current.src = mediaUrl(file.stored);
      return;
    }
    const url = URL.createObjectURL(file);
    image.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return <img ref={image} alt={decorative ? "" : file.name} className={className} />;
}
