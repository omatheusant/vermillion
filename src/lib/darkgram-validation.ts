import { videoBytes, videoSeconds } from "./darkgram-media";
import { Input, BlobSource, MP4, WEBM, EncodedPacketSink } from "mediabunny";
import sharp from "sharp";

export async function inspectMedia(blob: Blob, ext: string) {
  const bad = new Error("Arquivo inválido, incompleto ou incompatível.");
  if (!blob.size || blob.size > videoBytes) throw new Error("Arquivo excede o tamanho permitido.");
  if (ext === "webp" || ext === "png") {
    if (blob.type !== "image/" + ext) throw bad;
    const image = sharp(Buffer.from(await blob.arrayBuffer()), { limitInputPixels: 16000000, failOn: "warning" });
    const meta = await image.metadata();
    if (meta.format !== ext) throw bad;
    await image.stats();
    return { width: meta.width, height: meta.height };
  }
  if (!["webm", "mp4"].includes(ext) || blob.type !== "video/" + ext) throw bad;
  const input = new Input({ source: new BlobSource(blob), formats: [ext === "mp4" ? MP4 : WEBM] });
  try {
    const track = await input.getPrimaryVideoTrack();
    const audio = await input.getPrimaryAudioTrack();
    if (!track || !(ext === "mp4" ? ["avc"] : ["vp8", "vp9", "av1"]).includes((await track.getCodec()) ?? "")) throw bad;
    if (audio && !(ext === "mp4" ? ["aac"] : ["opus", "vorbis"]).includes((await audio.getCodec()) ?? "")) throw bad;
    const duration = await input.computeDuration();
    if (!Number.isFinite(duration) || duration <= 0 || duration > videoSeconds)
      throw new Error("Duração máxima de " + videoSeconds + " segundos.");
    let frames = 0,
      end = 0;
    for await (const packet of new EncodedPacketSink(track).packets()) {
      if (!packet.data.length || ++frames > videoSeconds * 240) throw bad;
      end = Math.max(end, packet.timestamp + packet.duration);
    }
    if (!frames || end > videoSeconds + 0.1 || end < duration - 1) throw bad;
    return { width: await track.getDisplayWidth(), height: await track.getDisplayHeight() };
  } finally {
    input.dispose();
  }
}
