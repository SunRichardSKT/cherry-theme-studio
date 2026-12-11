import { z } from "zod";

const id = z.string().trim().min(1);
const text = z.string().trim().min(1);
export const themeVersion = 5;

export const appNames = {
  messages: "消息",
  journal: "日记",
  meet: "见面",
  companion: "伴侣",
  theme: "主题",
  devices: "设备",
  settings: "设置",
  memory: "记忆库",
  schedule: "日程",
  phone: "电话",
  groups: "群聊",
  rolePhone: "角色手机",
  moments: "动态",
  album: "相册",
  room: "房间",
  listening: "一起听",
  games: "游戏",
  campaign: "跑团",
  writing: "创作",
  worldBook: "世界书",
  mapStudio: "地图工坊",
  wallet: "钱包",
  store: "商店",
  study: "专注",
  info: "天气与资讯",
  forum: "论坛",
} as const;

export type AppId = keyof typeof appNames;
export const dockApps = ["messages", "meet", "schedule", "memory"] as const satisfies readonly AppId[];
const defaultPages: readonly (readonly (AppId | null)[])[] = [
  ["companion", "phone", "groups", "rolePhone", "moments", "journal", "album", "theme", "room", "listening", "games", "settings"],
  ["campaign", "writing", "worldBook", "mapStudio", "wallet", "store", "study", "info", "devices", "forum", null, null],
];
export const maxLauncherPages = 16;
export const cellsPerPage = 12;
export const launcherMaxRows = 9;
const maxPageIcons = launcherMaxRows * 4;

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
export const appearancePages = ["home", "chat", "profile", "journal", "listening"] as const;
export const pageNames = { home: "桌面", chat: "聊天", profile: "人设", journal: "日记", listening: "一起听" } as const;
export type AppearancePage = (typeof appearancePages)[number];
const StyleSchema = z.object({
  font: z.enum(["system", "serif", "mono"]).optional(),
  radius: z.number().int().min(0).max(32).optional(),
  surface: z.enum(["solid", "glass", "flat"]).optional(),
});
export type ThemeStyle = z.infer<typeof StyleSchema>;
export const themeFonts = {
  system: 'system-ui, "Microsoft YaHei", sans-serif', serif: 'Georgia, "Songti SC", SimSun, serif',
  mono: 'ui-monospace, "Microsoft YaHei", monospace',
} as const;
export const themeSurfaces = {
  solid: { tint: "96%", blur: "0px", border: "13%", shadow: "0 8px 24px" },
  glass: { tint: "76%", blur: "17px", border: "20%", shadow: "0 12px 32px" },
  flat: { tint: "100%", blur: "0px", border: "0%", shadow: "0 0 0" },
};
const Appearance = StyleSchema.extend({ palette: PaletteSchema.partial().optional(), background: imageData.optional() });
export type Appearance = z.infer<typeof Appearance>;
const columns = z.union([z.literal(3), z.literal(4)]);
const labels = z.record(z.string(), text.max(16));
const icons = z.record(z.string(), imageData);
const WallpapersSchema = z.object({ mobile: imageData.optional(), desktop: imageData.optional() });
const widgets = z.array(WidgetSchema).max(Object.keys(widgetNames).length)
  .refine(value => new Set(value).size === value.length, "小组件不能重复");
const HomePagesSchema = z.array(z.array(id.nullable()).max(maxPageIcons)).min(1).max(maxLauncherPages);
const widgetPositions = z.partialRecord(WidgetSchema, z.number().int().min(0).max(maxLauncherPages - 1));
const CellSchema = z.object({ row: z.number().int().min(0).max(launcherMaxRows - 1), column: z.number().int().min(0).max(3) });
const TileCellsSchema = z.object({
  apps: z.record(id, CellSchema).optional(),
  widgets: z.partialRecord(WidgetSchema, CellSchema).optional(),
});
export type LauncherCell = z.infer<typeof CellSchema>;
export type LauncherTileCells = z.infer<typeof TileCellsSchema>;

export const bubbleStyle = z.object({
  fill: color, ink: color, radius: z.number().int().min(0).max(32),
  tail: z.boolean(), shadow: z.boolean(), motion: z.boolean(),
  sticker: imageData.max(600_000).optional(),
  size: z.number().int().min(14).max(46).optional(),
  corner: z.enum(["start","end"]).optional(),
});
export type BubbleStyle = z.infer<typeof bubbleStyle>;
export const bubblePair = z.object({sent:bubbleStyle.optional(), received:bubbleStyle.optional()})
  .refine(pair=>!!(pair.sent || pair.received),"至少选择一侧气泡");
export type BubblePair = z.infer<typeof bubblePair>;
export function bubbleVariables(skin?: BubbleStyle) {
  if (!skin) return {};
  return {
    "--cc-fill":skin.fill, "--cc-ink":skin.ink, "--cc-radius":skin.radius+"px",
    "--cc-tail":skin.tail ? '""' : "none", "--cc-shadow":skin.shadow ? "0 2px 7px color-mix(in srgb,"+skin.ink+" 13%,transparent)" : "none",
    "--cc-motion":skin.motion?"cc-pop .18s ease-out":"none",
    "--cc-decal":skin.sticker?'""':"none",
    "--cc-image":skin.sticker?'url("'+skin.sticker+'")':"none", "--cc-size":(skin.size??24)+"px",
    "--cc-pad-left": skin.sticker && skin.corner==="start" ? (skin.size??24)+"px" : ".75rem",
    "--cc-pad-right": skin.sticker && skin.corner!=="start" ? (skin.size??24)+"px" : ".75rem",
    "--cc-left":skin.corner==="start"?"-5px":"auto", "--cc-right":skin.corner==="start"?"auto":"-5px",
  };
}

export const ThemeSchema = z.object({
  format: z.literal("cherry-theme"),
  version: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(themeVersion)]),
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
  bubbles: bubblePair.optional(),
  bubblesOnly: z.literal(true).optional(),
  style: StyleSchema.optional(),
  wallpapers: WallpapersSchema.optional(),
  pages: z.partialRecord(z.enum(appearancePages), Appearance).optional(),
  music: z.object({ lyricSize: z.number().int().min(14).max(26).optional(), lyricAlign: z.enum(["start", "center"]).optional() }).optional(),
  layout: z.object({
    apps: z.array(id).optional(),
    columns: columns.optional(),
    companionCard: z.boolean().optional(),
    labels: labels.optional(),
    widgets: widgets.optional(),
    widgetPositions: widgetPositions.optional(),
    tileCells: TileCellsSchema.optional(),
    pages: HomePagesSchema.optional(),
  }).optional(),
}).refine(theme=>!theme.bubblesOnly || !!theme.bubbles,"气泡包缺少样式");
export type Theme = z.infer<typeof ThemeSchema>;

export const HomeCustomizationSchema = z.object({
  apps: z.array(id).optional(),
  columns: columns.optional(),
  labels: labels.optional(),
  icons: icons.optional(),
  wallpapers: WallpapersSchema.optional(),
  widgets: widgets.optional(),
  widgetPositions: widgetPositions.optional(),
  tileCells: TileCellsSchema.optional(),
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

export function themeStyle(theme: Theme, page?: AppearancePage) {
  const override = page ? theme.pages?.[page] : undefined;
  return {
    font: override?.font ?? theme.style?.font ?? "system",
    radius: override?.radius ?? theme.style?.radius,
    surface: override?.surface ?? theme.style?.surface ?? "solid",
  } as const;
}

export function launcherTheme(theme: Theme, local?: HomeCustomization) {
  return {
    apps: local?.apps ?? theme.layout?.apps,
    columns: local?.columns ?? theme.layout?.columns ?? 4,
    labels: { ...theme.layout?.labels, ...local?.labels },
    icons: { ...theme.icons, ...local?.icons },
    widgets: local?.widgets ?? theme.layout?.widgets ??
      (theme.layout?.companionCard === false ? defaultWidgets.filter(id => id !== "companion") : defaultWidgets),
    widgetPositions: { ...theme.layout?.widgetPositions, ...local?.widgetPositions },
    tileCells: {
      apps: { ...theme.layout?.tileCells?.apps, ...local?.tileCells?.apps },
      widgets: { ...theme.layout?.tileCells?.widgets, ...local?.tileCells?.widgets },
    },
    pages: local?.pages ?? (local?.apps ? undefined : theme.layout?.pages),
  };
}

export function launcherPages(order?: string[], saved?: (string | null)[][]): (string | null)[][] {
  const ids = Object.keys(appNames) as AppId[];
  const defaults = defaultPages.flatMap(page => page.filter((id): id is AppId => id !== null));
  const chunk = (items: readonly (string | null)[]) => Array.from({ length: Math.ceil(items.length / cellsPerPage) }, (_, index) =>
    Array.from({ length: cellsPerPage }, (_, cell) => items[index * cellsPerPage + cell] ?? null));
  if (!saved?.length) {
    if (!order?.length) return defaultPages.map(page => [...page]);
    return chunk([...new Set([...order.filter(id => Object.hasOwn(appNames, id)), ...ids])]);
  }
  const used = new Set<string>();
  const pages = saved.map(page => Array.from({ length: Math.max(cellsPerPage, page.length) }, (_, index) => {
    const value = page[index];
    if (!value || !Object.hasOwn(appNames, value) || used.has(value)) return null;
    used.add(value);
    return value;
  }));
  const missing = defaults.filter(id => !used.has(id));
  const added = chunk(missing);
  if (pages.length + added.length <= maxLauncherPages) return [...pages, ...added];
  // A full legacy layout still exposes every app within its supported page limit.
  const overflow = added.splice(maxLauncherPages - pages.length).flat().filter(id => id !== null);
  const result = [...pages, ...added];
  for (const id of overflow) {
    const page = result.find(page => page.includes(null));
    if (page) page[page.indexOf(null)] = id;
  }
  return result;
}

export type LauncherSurface = ReturnType<typeof launcherSurface>;

export function widgetColumns(id: WidgetKind, columns: number) {
  return id === "clock" || id === "companion" ? columns : Math.ceil(columns / 2);
}

export function launcherRows(columns: number, pages: ReadonlyArray<ReadonlyArray<string | null>>,
  widgets: WidgetKind[], positions: HomeCustomization["widgetPositions"], cells: LauncherTileCells) {
  const widgetRows = Math.max(0, ...pages.map((_, page) => Math.ceil(widgets
    .filter(id => (positions?.[id] ?? 0) === page).reduce((count, id) => count + widgetColumns(id, columns), 0) / columns)));
  const anchors = [
    ...pages.flatMap(page => page.flatMap(id => id && cells.apps?.[id] ? [cells.apps[id]!.row + 1] : [])),
    ...widgets.map(id => (cells.widgets?.[id]?.row ?? -1) + 1),
  ];
  const top = Math.min(widgets.length ? Math.max(2, widgetRows) : 0, 5);
  return { top, rows: Math.min(launcherMaxRows, Math.max(top + Math.ceil(cellsPerPage / columns) + 1,
    Math.ceil((Math.max(cellsPerPage, ...pages.map(page => page.length)) + columns * widgetRows) / columns), ...anchors)) };
}

export function launcherSurface(columns: number, rows: number, top: number, icons: ReadonlyArray<string | null>,
  widgets: WidgetKind[], cells: LauncherTileCells, moving?: { id: WidgetKind; cell: LauncherCell }) {
  const slots = Array.from({ length: rows * columns }, (_, index) => ({ row: Math.floor(index / columns), column: index % columns }));
  const occupied = new Set<number>();
  const cellIndex = (cell: LauncherCell) => cell.row * columns + cell.column;
  const free = (cell: LauncherCell, span: number) => cell.row >= 0 && cell.row < rows && cell.column >= 0 &&
    cell.column + span <= columns && Array.from({ length: span }, (_, offset) => !occupied.has(cellIndex(cell) + offset)).every(Boolean);
  function reserve(cell: LauncherCell, span: number) {
    for (let offset = 0; offset < span; offset++) occupied.add(cellIndex(cell) + offset);
  }
  function nearest(preferred: LauncherCell | undefined, span: number) {
    if (!preferred) return slots.find(cell => free(cell, span));
    const score = (cell: LauncherCell) => Math.abs(cell.row - preferred.row) * columns + Math.abs(cell.column - preferred.column);
    return slots.reduce<LauncherCell | undefined>((best, cell) => free(cell, span) && (!best || score(cell) < score(best)) ? cell : best, undefined);
  }
  const widgetCells: Partial<Record<WidgetKind, LauncherCell>> = {};
  function placeWidget(id: WidgetKind, preferred?: LauncherCell) {
    const span = widgetColumns(id, columns);
    const cell = nearest(preferred && { ...preferred, column: Math.min(preferred.column, columns - span) }, span);
    if (!cell) return;
    widgetCells[id] = cell;
    reserve(cell, span);
  }
  if (moving && widgets.includes(moving.id)) placeWidget(moving.id, moving.cell);
  const others = widgets.filter(id => id !== moving?.id);
  others.filter(id => cells.widgets?.[id]).forEach(id => placeWidget(id, cells.widgets?.[id]));
  others.filter(id => !cells.widgets?.[id]).forEach(id => placeWidget(id));
  const desired = icons.flatMap((id, index) => id ? [{
    id, cell: cells.apps?.[id] ? { ...cells.apps[id]!, column: Math.min(cells.apps[id]!.column, columns - 1) }
      : { row: top + Math.floor(index / columns), column: index % columns },
  }] : []);
  const appCells: Record<string, LauncherCell> = {};
  const shifted = desired.filter(({ id, cell }) => {
    if (!free(cell, 1)) return true;
    reserve(cell, 1);
    appCells[id] = cell;
    return false;
  });
  for (const { id, cell } of shifted) {
    const destination = nearest(cell, 1);
    if (destination) {
      reserve(destination, 1);
      appCells[id] = destination;
    }
  }
  return { appCells, widgetCells, slots };
}

export function moveLauncherWidget(
  widgets: WidgetKind[], positions: HomeCustomization["widgetPositions"], id: WidgetKind, page: number, before?: WidgetKind,
) {
  if (!widgets.includes(id) || page < 0 || page >= maxLauncherPages || before === id) return { widgets, widgetPositions: positions };
  const next = widgets.filter(item => item !== id);
  const index = before ? next.indexOf(before) : -1;
  next.splice(index < 0 ? next.length : index, 0, id);
  return { widgets: next, widgetPositions: { ...positions, [id]: page } };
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
