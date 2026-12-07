import { z } from "zod";

const id = z.string().trim().min(1);
const text = z.string().trim().min(1);
export const themeVersion = 3;

export const appNames = {
  messages: "消息",
  journal: "手记",
  meet: "见面",
  companion: "伴侣",
  theme: "主题",
  devices: "设备",
  settings: "设置",
  memory: "记忆库",
} as const;

export const widgetNames = {
  companion: "伴侣近况",
  clock: "日期与时间",
  appointment: "下次约定",
  location: "伴侣位置",
  memory: "最近记忆",
} as const;
export const widgetKinds = ["companion", "clock", "appointment", "location", "memory"] as const;
export const WidgetSchema = z.enum(widgetKinds);
export type WidgetKind = z.infer<typeof WidgetSchema>;
export const defaultWidgets: WidgetKind[] = ["clock", "companion"];

export const imageData = z.string().regex(
  /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/,
  "请选择 PNG、JPEG 或 WebP 图片",
);
const color = z.string().regex(/^#[0-9a-f]{6}$/i, "需要六位十六进制颜色");
export const PaletteSchema = z.object({ accent: color, background: color, ink: color, bubble: color });
export type Palette = z.infer<typeof PaletteSchema>;
export const appearancePages = ["home", "chat", "profile", "journal"] as const;
export const pageNames = { home: "桌面", chat: "聊天", profile: "人设", journal: "日记" } as const;
export type AppearancePage = (typeof appearancePages)[number];
const Appearance = z.object({
  palette: PaletteSchema.partial().optional(),
  background: imageData.optional(),
  font: z.enum(["system", "serif", "mono"]).optional(),
  radius: z.number().int().min(0).max(32).optional(),
});
export type Appearance = z.infer<typeof Appearance>;
const columns = z.union([z.literal(3), z.literal(4)]);
const labels = z.record(z.string(), text.max(16));
const icons = z.record(z.string(), imageData);
const widgets = z.array(WidgetSchema).max(Object.keys(widgetNames).length)
  .refine(value => new Set(value).size === value.length, "小组件不能重复");
const HomePagesSchema = z.array(z.array(id.nullable()).max(12)).min(1).max(12);

export const ThemeSchema = z.object({
  format: z.literal("cherry-theme"),
  version: z.union([z.literal(1), z.literal(2), z.literal(themeVersion)]),
  id,
  name: text,
  author: z.string(),
  remix: z.boolean().optional(),
  forkOf: z.object({ id, name: text, author: z.string() }).optional(),
  catalogRevision: id.optional(),
  palette: PaletteSchema,
  wallpaper: imageData.optional(),
  icons: icons.optional(),
  mobile: PaletteSchema.partial().optional(),
  desktop: PaletteSchema.partial().optional(),
  chat: PaletteSchema.partial().optional(),
  wallpapers: z.object({ mobile: imageData.optional(), desktop: imageData.optional() }).optional(),
  pages: z.partialRecord(z.enum(appearancePages), Appearance).optional(),
  layout: z.object({
    apps: z.array(id).optional(),
    columns: columns.optional(),
    companionCard: z.boolean().optional(),
    labels: labels.optional(),
    widgets: widgets.optional(),
    pages: HomePagesSchema.optional(),
  }).optional(),
});
export type Theme = z.infer<typeof ThemeSchema>;

export const HomeCustomizationSchema = z.object({
  apps: z.array(id).optional(),
  columns: columns.optional(),
  labels: labels.optional(),
  icons: icons.optional(),
  widgets: widgets.optional(),
  pages: HomePagesSchema.optional(),
});
export type HomeCustomization = z.infer<typeof HomeCustomizationSchema>;

export const defaultTheme: Theme = {
  format: "cherry-theme", version: 1, id: "cherry-letter", name: "樱桃信笺", author: "Cherry",
  palette: { accent: "#a63350", background: "#fbf8f4", ink: "#292125", bubble: "#f9e7ec" },
};

export function themeColors(theme: Theme, platform: "desktop" | "mobile", chat = false): Palette {
  return { ...theme.palette, ...theme[platform], ...(chat ? { ...theme.chat, ...theme.pages?.chat?.palette } : {}) };
}

export function launcherTheme(theme: Theme, local?: HomeCustomization) {
  return {
    apps: local?.apps ?? theme.layout?.apps,
    columns: local?.columns ?? theme.layout?.columns ?? 4,
    labels: { ...theme.layout?.labels, ...local?.labels },
    icons: { ...theme.icons, ...local?.icons },
    widgets: local?.widgets ?? theme.layout?.widgets ??
      (theme.layout?.companionCard === false ? defaultWidgets.filter(id => id !== "companion") : defaultWidgets),
    pages: local?.pages ?? (local?.apps ? undefined : theme.layout?.pages),
  };
}

export function launcherPages(order?: string[], saved?: (string | null)[][]): (string | null)[][] {
  const ids = Object.keys(appNames);
  const used = new Set<string>();
  // Nulls retain empty slots. Only apps missing from all pages are assigned slots.
  const pages = (saved?.length ? saved : [[]]).map(page => Array.from({ length: 12 }, (_, index) => {
    const value = page[index];
    if (!value || !ids.includes(value) || used.has(value)) return null;
    used.add(value);
    return value;
  }));
  for (const id of [...new Set([...(order ?? []), ...ids])]) {
    if (!ids.includes(id) || used.has(id)) continue;
    const page = pages.find(page => page.includes(null));
    if (page) page[page.indexOf(null)] = id;
  }
  return pages;
}

export function moveLauncherIcon(pages: (string | null)[][], id: string, page: number, cell: number) {
  const target = pages[page];
  const from = pages.findIndex(places => places.includes(id));
  if (!target || from < 0 || cell < 0 || cell >= target.length) return pages;
  const old = pages[from]!.indexOf(id);
  if (page === from && cell === old) return pages;
  const next = pages.map(places => places.slice());
  next[from]![old] = target[cell] ?? null;
  next[page]![cell] = id;
  return next;
}

export const CatalogSchema = z.object({
  format: z.literal("cherry-catalog"),
  version: z.literal(1),
  themes: z.array(z.object({ id, name: text, revision: id, file: text, author: z.string().optional() })),
});
