export type VideoSources = { av1: string; h264: string };

const AV1_TYPE = 'video/mp4; codecs="av01.0.08M.08"';

let av1Support: boolean | null = null;

/** AV1 is ~half the bytes of H.264; fall back where the browser can't decode it (older Safari). */
export function pickVideoSrc(video: HTMLVideoElement, sources: VideoSources): string {
  if (av1Support === null) av1Support = video.canPlayType(AV1_TYPE) !== "";
  return av1Support ? sources.av1 : sources.h264;
}
