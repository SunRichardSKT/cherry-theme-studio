import type { Palette } from "./contract/cherryTheme";

export async function paletteFromImage(source: string): Promise<Palette> {
  const image = new Image();
  image.src = source;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 48;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("当前设备无法读取图片配色");
  context.drawImage(image, 0, 0, 48, 48);
  const { data } = context.getImageData(0, 0, 48, 48);
  const colors = new Map<
    number,
    { weight: number; rgb: [number, number, number] }
  >();
  for (let i = 0; i < data.length; i += 4) {
    const rgb: [number, number, number] = [
      data[i]!,
      data[i + 1]!,
      data[i + 2]!,
    ];
    if (data[i + 3]! < 160) continue;
    const bucket = rgb.reduce(
      (value, channel) => value * 8 + (channel >> 5),
      0,
    );
    const chroma = Math.max(...rgb) - Math.min(...rgb);
    const weight = 0.25 + (chroma / 255) * 2;
    colors.set(bucket, {
      rgb,
      weight: (colors.get(bucket)?.weight ?? 0) + weight,
    });
  }
  const color = [...colors.values()].sort((a, b) => b.weight - a.weight)[0]
    ?.rgb;
  if (!color) throw new Error("图片里没有可取样的颜色");
  const mix = (target: number, share: number) =>
    "#" +
    color
      .map((channel) =>
        Math.round(channel * (1 - share) + target * share)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("");
  const contrast = color[0] * 0.2126 + color[1] * 0.7152 + color[2] * 0.0722;
  return {
    accent: mix(0, Math.max(0.15, 1 - 105 / Math.max(contrast, 105))),
    background: mix(255, 0.94),
    bubble: mix(255, 0.84),
    ink: mix(12, 0.76),
  };
}
