interface VideoEmbedProps {
  videoUrl?: string | null;
  title?: string | null;
}

function getEmbedUrl(value: string): string | undefined {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return undefined;
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;

  const hostname = url.hostname.toLowerCase().replace(/^www\./, "");

  if (hostname === "youtu.be" || hostname === "youtube.com" || hostname === "youtube-nocookie.com") {
    const segments = url.pathname.split("/").filter(Boolean);
    const videoId =
      hostname === "youtu.be"
        ? segments[0]
        : url.pathname === "/watch"
          ? url.searchParams.get("v")
          : ["embed", "shorts", "live"].includes(segments[0] ?? "")
            ? segments[1]
            : undefined;

    return videoId && /^[A-Za-z0-9_-]{11}$/.test(videoId)
      ? `https://www.youtube-nocookie.com/embed/${videoId}`
      : undefined;
  }

  if (hostname === "vimeo.com" || hostname === "player.vimeo.com") {
    const match =
      hostname === "player.vimeo.com"
        ? url.pathname.match(/^\/video\/(\d+)\/?$/)
        : url.pathname.match(/^\/(\d+)(?:\/([A-Za-z0-9]+))?\/?$/);
    if (!match) return undefined;

    const embedUrl = new URL(`https://player.vimeo.com/video/${match[1]}`);
    const privacyHash = match[2] ?? url.searchParams.get("h");
    if (privacyHash) embedUrl.searchParams.set("h", privacyHash);
    return embedUrl.toString();
  }

  return undefined;
}

export default function VideoEmbed({ videoUrl, title }: VideoEmbedProps) {
  const embedUrl = videoUrl ? getEmbedUrl(videoUrl.trim()) : undefined;

  if (!embedUrl) {
    return (
      <p className="video-embed-error" role="status">
        Add a valid YouTube or Vimeo video URL to embed this video.
      </p>
    );
  }

  return (
    <figure className="video-embed">
      <div className="video-embed-frame">
        <iframe
          src={embedUrl}
          title={title?.trim() || "Embedded video"}
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      </div>
    </figure>
  );
}
