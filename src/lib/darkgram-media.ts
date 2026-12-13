export const videoPath = (src?: string | null) => /\.(mp4|webm)$/i.test(src ?? "");
export const videoBytes = (Number(process.env.NEXT_PUBLIC_DARKGRAM_VIDEO_MB) || 20) * 1024 * 1024;
export const videoSeconds = Number(process.env.NEXT_PUBLIC_DARKGRAM_VIDEO_SECONDS) || 90;
