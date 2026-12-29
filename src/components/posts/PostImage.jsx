import { useState } from "react";
import { Boxes, ImageOff } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Loading } from "../ui/loading";

// The parent supplies the frame. Only the decorative backdrop is cropped.
export function PostImage({ file, external = false, alt = "", large = false, backdrop = true }) {
  const { t } = useTranslation();
  const [status, setStatus] = useState("pending");
  if (!file || status === "error") {
    return large ? (
      <span className="grid justify-items-center gap-2 text-sm text-muted-foreground">
        <ImageOff className="size-8" />{t("browser.imageFailed")}
      </span>
    ) : <Boxes className="size-10 text-muted-foreground" />;
  }
  const src = external ? file : import.meta.env.VITE_CDN_URL + "/" + encodeURIComponent(file);
  const loading = large ? "eager" : "lazy";
  return (
    <>
      {backdrop && (
        <img alt="" aria-hidden="true" loading={loading} src={src}
          className="absolute inset-0 size-full scale-125 object-cover opacity-60 blur-xl saturate-75 dark:opacity-45" />
      )}
      {large && status === "pending" && <Loading className="absolute inset-0 min-h-0" />}
      <img src={src} alt={alt} loading={loading} draggable={false}
        onLoad={large ? () => setStatus("loaded") : undefined} onError={() => setStatus("error")}
        className="absolute inset-0 size-full object-contain" />
    </>
  );
}
