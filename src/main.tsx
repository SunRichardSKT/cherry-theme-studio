import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createRoot } from "react-dom/client";
import { ArrowDownToLine, ArrowUpRight, BookOpen, CalendarDays, Camera, Check, ChevronDown, Clock3, CloudSun, Dices, GitFork,
  Globe, Heart, ImagePlus, Lamp, LayoutGrid, LibraryBig, Map as MapIcon, MapPin, MessageCircle, Music2, Palette as PaletteIcon,
  PenLine, Phone, Play, Plus, Puzzle, Radio, ReceiptText, Settings, ShoppingBag, SkipBack, SkipForward, Upload, Users, Wallet, type LucideIcon } from "lucide-react";
import { strToU8, zipSync } from "fflate";
import {
  appNames, appearancePages, CatalogSchema, defaultTheme, imageData, launcherPages, launcherTheme, moveLauncherIcon,
  pageNames, themeColors, themeFonts, themeStyle, themeSurfaces, ThemeSchema, themeVersion, widgetKinds, widgetNames,
  cellsPerPage, dockApps, launcherRows, launcherSurface, maxLauncherPages, widgetColumns,
  type AppId, type AppearancePage, type LauncherCell, type Palette, type Theme, type ThemeStyle,
} from "./contract/cherryTheme";
import { paletteFromImage } from "./paletteFromImage";
import "./studio.css";
import { BubbleEditor } from "./BubbleEditor";
import { bubbleVariables } from "./contract/cherryTheme";

const homepage = import.meta.env.BASE_URL;
const repo = "https://github.com/SunRichardSKT/cherry-theme-studio";
const submitUrl = repo + "/issues/new?template=share-theme.yml";
const fields = { accent: "主色", background: "背景", ink: "文字", bubble: "气泡" } as const;
const icons: Record<AppId, LucideIcon> = {
  messages: MessageCircle, journal: BookOpen, meet: MapPin, companion: Heart, theme: PaletteIcon, devices: Radio,
  settings: Settings, memory: LibraryBig, schedule: CalendarDays, phone: Phone, groups: Users, rolePhone: ReceiptText,
  moments: CloudSun, album: Camera, room: Lamp, listening: Music2, games: Puzzle, campaign: Dices, writing: PenLine,
  worldBook: BookOpen, mapStudio: MapIcon, wallet: Wallet, store: ShoppingBag, study: Clock3, info: Globe, forum: MessageCircle,
};
type Mode = "catalog" | "editor";
type Platform = "mobile" | "desktop";
type Scope = "all" | Platform | AppearancePage;
type CatalogRow = { revision: string; theme: Theme };
const asset = (name: string) => homepage + name;

function newTheme(base: Theme = defaultTheme, blank = false): Theme {
  return { ...base, version: themeVersion, id: crypto.randomUUID(), name: blank ? "我的 Cherry 主题" : base.name + " · 新版",
    author: "", catalogRevision: undefined, ...(blank ? {} : { forkOf: { id: base.id, name: base.name, author: base.author } }) };
}
function download(name: string, object: Blob) {
  const url = URL.createObjectURL(object);
  const link = document.createElement("a");
  link.href = url; link.download = name; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}
const filenameFor = (theme: Theme) => (theme.name.replace(/[<>:"/\\|?*]/g, "-").trim() || "cherry-theme") + ".cherry-theme.json";
const serialize = (theme: Theme) => JSON.stringify(ThemeSchema.parse(theme), null, 2) + "\n";
function bubblePack(theme: Theme): Theme {
  return ThemeSchema.parse({ ...defaultTheme, id:crypto.randomUUID(), version:themeVersion,
    name:theme.name.replace(/ · 气泡$/, "")+" · 气泡", author:theme.author, remix:theme.remix,
    forkOf:theme.forkOf, bubblesOnly:true, bubbles:theme.bubbles });
}
function downloadTheme(theme: Theme) {
  download(filenameFor(theme), new Blob([serialize(theme)], { type: "application/json" }));
}
function submitPackage(theme: Theme) {
  if (!theme.author.trim()) throw Error("投稿前请填写作者署名");
  const bytes = zipSync({ [filenameFor(theme)]: strToU8(serialize(theme)) });
  download(filenameFor(theme).replace(/\.json$/, ".zip"), new Blob([new Uint8Array(bytes).buffer], { type: "application/zip" }));
}
async function pickImage(file: File) {
  return new Promise<string>((resolve,reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = imageData.safeParse(reader.result);
      if (result.success) resolve(result.data); else reject(Error("请选择 PNG、JPEG 或 WebP"));
    };
    reader.onerror = () => reject(Error("无法读取图片"));
    reader.readAsDataURL(file);
  });
}

function Icon({ id, theme }: { id: AppId; theme: Theme }) {
  const Glyph = icons[id];
  return <span className="app-icon" aria-hidden="true">{theme.icons?.[id]
    ? <img src={theme.icons[id]} alt="" /> : <Glyph size={19} strokeWidth={1.65} />}</span>;
}

function Wallpaper(theme: Theme, platform: Platform) {
  return theme.wallpapers?.[platform] ?? theme.pages?.home?.background ?? theme.wallpaper;
}

function previewPages(layout: ReturnType<typeof launcherTheme>) {
  const pages = launcherPages(layout.apps, layout.pages);
  const count = Math.max(pages.length, ...layout.widgets.map(id => (layout.widgetPositions[id] ?? 0) + 1));
  while (pages.length < count) pages.push(Array.from({ length: cellsPerPage }, () => null));
  return pages;
}

function Preview({ theme, platform, page, homePage = 0 }: { theme: Theme; platform: Platform; page: AppearancePage; homePage?: number }) {
  const override = theme.pages?.[page];
  const colors = { ...themeColors(theme, platform, page === "chat"), ...override?.palette };
  const picture = page === "home" ? Wallpaper(theme, platform) ?? asset("cherry-wallpaper.webp") : override?.background;
  const layout = launcherTheme(theme);
  const pages = previewPages(layout);
  const pageIndex = Math.min(homePage, pages.length - 1);
  const widgets = layout.widgets.filter(id => (layout.widgetPositions[id] ?? 0) === pageIndex);
  const { rows, top } = launcherRows(layout.columns, pages, layout.widgets, layout.widgetPositions, layout.tileCells);
  const surface = launcherSurface(layout.columns, rows, top, pages[pageIndex]!, widgets, layout.tileCells);
  const position = (cell: LauncherCell, span = 1) => ({ gridRow: cell.row + 1, gridColumn: `${cell.column + 1} / span ${span}` });
  const background = picture ? "url("+picture+")" : "none";
  const look = themeStyle(theme, page);
  const material = themeSurfaces[look.surface];
  return <div className={"preview preview-"+platform} data-page={page} style={{
    "--skin-bg": colors.background, "--skin-ink": colors.ink, "--skin-accent": colors.accent,
    "--skin-bubble": colors.bubble, "--skin-radius": (look.radius ?? (page === "listening" ? 20 : 14)) + "px",
    "--skin-picture": background, "--skin-columns": layout.columns, fontFamily: themeFonts[look.font],
    "--skin-tint": material.tint, "--skin-blur": material.blur, "--skin-border": material.border, "--skin-shadow": material.shadow,
    "--skin-lyric-size": (theme.music?.lyricSize ?? 17) + "px", "--skin-lyric-align": theme.music?.lyricAlign ?? "center",
  } as CSSProperties}>
    <div className="preview-shell">
      <div className="preview-status"><span>{platform === "mobile" ? "19:24" : "Cherry 机"}</span><span>{platform === "mobile" ? "•••" : "消息　见面　人设"}</span></div>
      {page === "home" ? <div className="preview-home">
        <div className="preview-apps preview-desktop-grid" style={{ "--skin-rows": rows } as CSSProperties}>
          {widgets.map(id => {
            const cell = surface.widgetCells[id];
            return cell && <div className="preview-widget" key={id} style={position(cell, widgetColumns(id, layout.columns))}>
              <small>{widgetNames[id]}</small><strong>{({ companion: "可以聊会儿吗？", appointment: "周末去看海", location: "在纸灯书店", memory: "雨天的咖啡馆", clock: "19:24" })[id]}</strong>
            </div>;
          })}
          {Object.entries(surface.appCells).map(([id, cell]) => <div key={id} style={position(cell)}>
            <Icon id={id as AppId} theme={theme} /><small>{layout.labels[id] ?? appNames[id as AppId]}</small>
          </div>)}
        </div>
        {platform === "mobile" && <div className="preview-apps preview-dock">{dockApps.map(id =>
          <div key={id}><Icon id={id} theme={theme} /><small>{layout.labels[id] ?? appNames[id]}</small></div>)}</div>}
      </div> : page === "chat" ? <div className="preview-conversation">
        <h3>晚舟</h3><small>当前位置 · 纸灯书店</small>
        {(["外面开始下小雨了。","那我们找个靠窗的位置吧。","我给你留了座位。"]).map((text,i)=>{
          const side=i===1?"sent":"received",skin=theme.bubbles?.[side];
          return <p key={i} data-cc={skin?side:undefined} style={bubbleVariables(skin) as CSSProperties}>{text}</p>;
        })}
        <div className="mock-composer">写消息…</div>
      </div> : page === "listening" ? <div className="preview-music">
        <h3>一起听</h3>
        <div className="preview-music-card">
          <div className="preview-music-track"><span><Music2 size={24} /></span><div><strong>窗边的晚风</strong><small>晚舟</small></div></div>
          <div className="preview-music-progress" />
          <div className="preview-music-controls"><SkipBack size={14} /><span><Play size={17} /></span><SkipForward size={14} /></div>
        </div>
        <div className="preview-music-lyrics" aria-label="浮动歌词预览">
          <strong>让晚风停在窗边</strong><span>我们再听一遍</span></div>
      </div> : <div className="preview-conversation">
        <span className="mock-avatar">晚</span>
        <h3>{page === "profile" ? "晚舟" : "雨天的约定"}</h3>
        <p>{page === "profile" ? "喜欢纸灯、旧唱片和雨天的书店。" : "今天坐在窗边，听雨敲了一整个下午。"}</p>
      </div>}
    </div>
  </div>;
}

function App() {
  const [mode, setMode] = useState<Mode>("catalog");
  const [themes, setThemes] = useState<CatalogRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [draft, setDraft] = useState<Theme>();
  const [active, setActive] = useState<Theme>();
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const detail = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const ac = new AbortController();
    const address = new URL(asset("catalog.json"), location.href);
    async function json(url: URL) {
      const response = await fetch(url, { signal: ac.signal });
      if (!response.ok) throw Error("主题目录暂时不可用");
      return response.json();
    }
    void (async () => {
      try {
        const catalog = CatalogSchema.parse(await json(address));
        const rows = await Promise.all(catalog.themes.map(async entry => ({
          revision: entry.revision,
          theme: ThemeSchema.parse(await json(new URL(entry.file, address))),
        })));
        setThemes(rows);
      } catch (err) {
        if (!ac.signal.aborted) setError(err instanceof Error ? err.message : String(err));
      } finally { if (!ac.signal.aborted) setLoaded(true); }
    })();
    return () => ac.abort();
  }, []);

  function act(work: () => void | Promise<void>) {
    setNotice(""); setError("");
    void Promise.resolve().then(work).catch(err => setError(err instanceof Error ? err.message : String(err)));
  }
  function begin(theme?: Theme) {
    setDraft(newTheme(theme, !theme)); setMode("editor"); setError(""); setNotice("");
    detail.current?.close();
    window.scrollTo(0,0);
  }
  function inspect(theme: Theme) {
    setActive(theme);
    detail.current?.showModal();
  }
  const items = themes.filter(({ theme }) => (theme.name+" "+theme.author).toLowerCase().includes(search.trim().toLowerCase()));
  return <>
    <header className="site-header">
      <a className="wordmark" href={homepage}><img src={asset("cherry-icon.png")} alt="" /> <span>Cherry 主题工坊</span></a>
      <nav aria-label="工坊导航">
        <button type="button" aria-current={mode === "catalog" ? "page" : undefined} onClick={() => setMode("catalog")}>主题库</button>
        <button type="button" aria-current={mode === "editor" ? "page" : undefined} onClick={() => draft ? setMode("editor") : begin()}>在线工坊</button>
      </nav>
      <a className="header-repo" href={repo} target="_blank" rel="noreferrer" aria-label="GitHub 仓库"><GitFork size={20} /></a>
    </header>
    <main>
      {mode === "catalog" ? <>
        <section className="gallery-hero">
          <div>
            <h1>给 Cherry<br />换套主题。</h1>
            <p>挑一套喜欢的，或做出自己的壁纸、图标和桌面。</p>
            <div className="actions">
              <button className="primary" type="button" onClick={() => begin()}><Plus size={18} /> 设计主题</button>
              <button type="button" onClick={() => file.current?.click()}><Upload size={17} /> 导入主题</button>
            </div>
          </div>
          <div className="hero-art"><Preview theme={defaultTheme} platform="mobile" page="home" /></div>
        </section>
        <section className="collection">
          <div className="section-head">
            <div><h2>共享主题</h2><p>下载后，在 Cherry 的主题库导入。</p></div>
            <input aria-label="搜索主题" placeholder="搜索主题或作者" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          {!loaded && <p role="status">正在读取目录…</p>}
          {loaded && !items.length && <p>{search ? "没有匹配的主题。" : "目录中还没有主题。"}</p>}
          <div className="theme-grid">{items.map(({theme,revision}) => <button type="button" className="catalog-card" key={theme.id+revision}
            onClick={() => inspect(theme)} style={{ "--cover": theme.palette.background, "--cover-accent": theme.palette.accent, "--cover-bubble": theme.palette.bubble, "--cover-ink": theme.palette.ink } as CSSProperties}>
            <div className="catalog-art" aria-hidden="true"><span /><span /><span /></div>
            <strong>{theme.name}</strong><small>{theme.bubblesOnly?"气泡包 · ":""}{theme.author}</small><ArrowUpRight size={19} aria-hidden="true" />
          </button>)}</div>
          <a href={submitUrl} rel="noreferrer" target="_blank" className="text-link">提交你制作的主题 <ArrowUpRight size={16} /></a>
        </section>
      </> : draft && <Editor theme={draft} change={setDraft} act={act}
        upload={() => file.current?.click()} exportTheme={() => act(() => {
          downloadTheme(draft); setNotice("主题已下载，可导入 Cherry。");
        })} submit={() => act(() => {
          submitPackage(draft); setNotice("投稿包已下载。可在 GitHub 的主题投稿里上传。");
        })} />}
      {notice && <div className="feedback" role="status"><Check size={16} />{notice}</div>}
      {error && <div className="feedback error" role="alert">{error}</div>}
    </main>
    <input ref={file} type="file" hidden accept=".json,application/json" onChange={event => {
      const selection = event.target.files?.[0]; event.target.value = "";
      if (selection) act(async () => {
        setDraft(ThemeSchema.parse(JSON.parse(await selection.text())));
        setMode("editor"); window.scrollTo(0,0);
      });
    }} />
    <dialog ref={detail} className="theme-modal">
      {active && <div>
        <div className="section-head"><div><h2>{active.name}</h2><p>{active.author}</p></div><button type="button" onClick={() => detail.current?.close()}>关闭</button></div>
        <Preview theme={active} platform="mobile" page="chat" />
        <div className="actions">
          <button type="button" className="primary" onClick={() => act(() => downloadTheme(active))}><ArrowDownToLine size={17} /> 下载主题</button>
          {active.remix && <button type="button" onClick={() => begin(active)}>用作模板</button>}
        </div>
      </div>}
    </dialog>
    <footer><span>Cherry 主题协议 v{themeVersion}</span><a href={repo} target="_blank" rel="noreferrer">工坊源码</a></footer>
  </>;
}

function Editor({ theme, change, act, upload, exportTheme, submit }: {
  theme: Theme; change: (value: Theme) => void; act: (action: () => void | Promise<void>) => void;
  upload: () => void; exportTheme: () => void; submit: () => void;
}) {
  const [platform,setPlatform] = useState<Platform>("mobile");
  const [page,setPage] = useState<AppearancePage>(theme.bubblesOnly?"chat":"home");
  const [scope,setScope] = useState<Scope>("all");
  const [panel,setPanel] = useState<"colors"|"wall"|"icons"|"share"|"bubbles">(theme.bubblesOnly?"bubbles":"colors");
  const [icon, setIcon] = useState<AppId>("messages");
  const [homePage, setHomePage] = useState(0);
  const layout = launcherTheme(theme);
  const pages = previewPages(layout);
  const currentPage = Math.min(homePage,pages.length - 1);
  const pageScope = appearancePages.find(value => value === scope);
  const override = pageScope ? theme.pages?.[pageScope] : undefined;
  const palette = scope === "all" ? theme.palette : pageScope ? override?.palette : theme[scope as Platform];
  const inherited = themeStyle(theme);
  const style = pageScope ? override : theme.style;
  const inheritedColors = themeColors(theme, platform, pageScope === "chat");
  const ordered = [...new Set([...(layout.apps ?? []), ...Object.keys(appNames)])].filter(id => Object.hasOwn(appNames,id)) as AppId[];
  function edit(patch: Partial<Theme>) { change({ ...theme, bubblesOnly:undefined, ...patch, version: themeVersion }); }
  function paletteEdit(next: Partial<Palette>) {
    if (pageScope) edit({ pages: { ...theme.pages, [pageScope]: { ...override, palette: { ...palette, ...next } } } });
    else if (scope === "all") edit({ palette: { ...theme.palette, ...next } });
    else edit({ [scope]: { ...palette, ...next } });
  }
  function editWallpaper(value: string | undefined) {
    if (pageScope) edit({ pages: { ...theme.pages, [pageScope]: { ...override, background: value } } });
    else if (scope === "all") edit({ wallpaper: value });
    else edit({ wallpapers: { ...theme.wallpapers, [scope]: value } });
  }
  function editStyle(patch: Partial<ThemeStyle>) {
    if (pageScope) edit({ pages: { ...theme.pages, [pageScope]: { ...override, ...patch } } });
    else edit({ style: { ...theme.style, ...patch } });
  }
  return <section className="editor">
    <div className="section-head editor-heading"><div><h1>编辑主题</h1><p>预览会随你的调整更新。</p></div>
      <div className="actions"><button type="button" onClick={upload}><Upload size={17} /> 导入</button>
        <button type="button" className="primary" onClick={exportTheme}><ArrowDownToLine size={17} /> 导出主题</button></div>
    </div>
    <div className="editor-workspace">
      <div className="preview-pane">
        <div className="preview-toolbar">
          <div className="segmented">{(["mobile","desktop"] as const).map(value => <button key={value} type="button"
            aria-pressed={platform === value} onClick={() => setPlatform(value)}>{value === "mobile" ? "手机" : "Windows"}</button>)}</div>
          <label className="preview-page"><span className="sr-only">预览页面</span>
            <select aria-label="预览页面" value={page} onChange={e => setPage(e.target.value as AppearancePage)}>
              {appearancePages.map(id => <option key={id} value={id}>{pageNames[id]}</option>)}
            </select><ChevronDown size={14} aria-hidden="true" /></label>
        </div>
        <Preview theme={theme} platform={platform} page={page} homePage={currentPage} />
      </div>
      <div className="editor-pane">
        <label>主题名称<input value={theme.name} onChange={e => edit({ name: e.target.value })} /></label>
        <div className="editor-tabs" aria-label="工坊编辑分区">
          {([["colors","配色"],["wall","壁纸"],["icons","桌面"],["bubbles","气泡"],["share","分享"]] as const).map(([id,label]) => <button
            key={id} type="button" aria-pressed={panel===id} onClick={() => {setPanel(id);if(id==="bubbles")setPage("chat");}}>{label}</button>)}
        </div>
        {panel==="bubbles" && <BubbleEditor pair={theme.bubbles} act={act}
          change={bubbles=>edit({bubbles,bubblesOnly:undefined})}
          download={()=>act(()=>downloadTheme(bubblePack(theme)))}/>}
        {(panel === "colors" || panel === "wall") && <label>编辑范围
          <select aria-label="编辑范围" value={scope} onChange={e => {
            const value = e.target.value as Scope; setScope(value);
            if (value === "mobile" || value === "desktop") setPlatform(value);
            else if (value !== "all") setPage(value);
          }}>
            <option value="all">整机</option><option value="mobile">手机</option><option value="desktop">Windows</option>
            {appearancePages.map(id => <option key={id} value={id}>{pageNames[id]}</option>)}
          </select></label>}
        {panel === "colors" && <>
          <div className="color-grid">{(Object.keys(fields) as (keyof Palette)[]).map(key => <label key={key}>
            <input type="color" value={palette?.[key] ?? inheritedColors[key]} onChange={e => paletteEdit({ [key]: e.target.value })} />
            <span>{fields[key]}<small>{palette?.[key] ?? `跟随 ${inheritedColors[key]}`}</small></span>
          </label>)}</div>
          <UploadImage title="图片取色" act={act} set={async image => paletteEdit(await paletteFromImage(image))} />
          {(scope === "all" || pageScope) && <div className="field-grid">
            <label>字体<select aria-label="字体" value={style?.font ?? ""} onChange={e => editStyle({ font: (e.target.value || undefined) as ThemeStyle["font"] })}>
              <option value="">{pageScope ? "跟随整机" : "默认字体"}</option>
              <option value="system">系统</option><option value="serif">衬线</option><option value="mono">等宽</option>
            </select></label>
            <label>圆角<input type="number" min={0} max={32} value={style?.radius ?? ""} placeholder={String((pageScope ? inherited.radius : undefined) ?? (pageScope === "listening" ? 20 : 14))}
              onChange={e => editStyle({ radius: e.target.value === "" ? undefined : Math.min(32, Math.max(0, Math.round(Number(e.target.value)))) })} /></label>
            <label>面板质感<select aria-label="面板质感" value={style?.surface ?? ""} onChange={e => editStyle({ surface: (e.target.value || undefined) as ThemeStyle["surface"] })}>
              <option value="">{pageScope ? "跟随整机" : "默认质感"}</option>
              <option value="solid">实色</option><option value="glass">磨砂玻璃</option><option value="flat">极简</option>
            </select></label>
          </div>}
          {pageScope === "listening" && <div className="field-grid">
            <label>歌词字号<input type="range" aria-label="歌词字号" min={14} max={26} value={theme.music?.lyricSize ?? 17}
              onChange={e => edit({ music: { ...theme.music, lyricSize: Number(e.target.value) } })} /></label>
            <label>歌词对齐<select aria-label="歌词对齐" value={theme.music?.lyricAlign ?? "center"} onChange={e =>
              edit({ music: { ...theme.music, lyricAlign: e.target.value === "start" ? "start" : "center" } })}>
              <option value="center">居中</option><option value="start">靠左</option></select></label>
          </div>}
          {pageScope && <button type="button" onClick={() => {
            const pages = { ...theme.pages }; delete pages[pageScope];
            edit({ pages, ...(pageScope === "listening" ? { music: undefined } : {}) });
          }}>该页面跟随整机</button>}
        </>}
        {panel === "wall" && <div className="actions">
          <UploadImage title="上传壁纸" act={act} set={editWallpaper} />
          <button type="button" onClick={() => editWallpaper(undefined)}>恢复默认</button>
        </div>}
        {panel === "icons" && <>
          <div className="icon-palette">{ordered.map(id => <button key={id} type="button" aria-pressed={id === icon}
            onClick={() => setIcon(id)}><Icon id={id} theme={theme} /><small>{layout.labels[id] ?? appNames[id]}</small></button>)}</div>
          <label>图标名称<input value={layout.labels[icon] ?? ""} placeholder={appNames[icon]} maxLength={16}
            onChange={e => {
              const labels = {...layout.labels};
              if (e.target.value.trim()) labels[icon] = e.target.value; else delete labels[icon];
              edit({ layout: { ...theme.layout, labels } });
            }} /></label>
          <div className="actions">
            <UploadImage title="上传图标" act={act} set={image => edit({ icons: { ...theme.icons, [icon]: image } })} />
            <button type="button" onClick={() => {
              const icons = { ...theme.icons }; delete icons[icon]; edit({ icons });
            }}>恢复默认图标</button>
          </div>
          <label>每行图标数<select value={layout.columns} onChange={e =>
            edit({ layout: { ...theme.layout, columns: e.target.value === "3" ? 3 : 4 } })}><option>3</option><option>4</option></select></label>
          <fieldset><legend>桌面页与格位</legend>
            <div className="actions">
              {pages.map((_,index) => <button key={index} type="button" aria-pressed={index === currentPage} onClick={() => {
                setHomePage(index); setPage("home");
              }}>第 {index + 1} 页</button>)}
              <button type="button" disabled={pages.length >= maxLauncherPages} onClick={() => {
                setHomePage(pages.length); setPage("home");
                edit({ layout: { ...theme.layout, pages: [...pages, Array.from({ length: cellsPerPage }, () => null)] } });
              }}>新增页面</button>
              {pages.length > 1 && pages[currentPage]!.every(slot => !slot) &&
                !layout.widgets.some(id => (layout.widgetPositions[id] ?? 0) === currentPage) &&
                <button type="button" onClick={() => edit({ layout: { ...theme.layout, pages: pages.filter((_,index) => index !== currentPage),
                  widgetPositions: Object.fromEntries(Object.entries(layout.widgetPositions).map(([id, page]) =>
                    [id, page > currentPage ? page - 1 : page])) } })}>移除空白页</button>}
            </div>
            <p className="hint">{pages.some(row => row.includes(icon)) ? `把「${layout.labels[icon] ?? appNames[icon]}」放到这里`
              : `「${layout.labels[icon] ?? appNames[icon]}」位于常驻 Dock`}</p>
            <div className="studio-slot-grid" style={{ "--skin-columns": layout.columns } as CSSProperties}>
              {pages[currentPage]!.map((id,index) => <button key={index} type="button" aria-label={"放到第 " + (index+1) + " 格"}
                disabled={!pages.some(row => row.includes(icon))}
                onClick={() => {
                  const appCells = { ...layout.tileCells.apps };
                  delete appCells[icon];
                  if (id) delete appCells[id];
                  setPage("home"); edit({ layout: { ...theme.layout, pages: moveLauncherIcon(pages,icon,currentPage,index),
                    tileCells: { ...layout.tileCells, apps: appCells } } });
                }}>{id ? <Icon id={id as AppId} theme={theme} /> : <Plus size={15} />}</button>)}
            </div>
          </fieldset>
          <fieldset><legend>桌面小组件</legend>
            {widgetKinds.map(id => <div className="widget-placement" key={id}><label className="check"><input type="checkbox" checked={layout.widgets.includes(id)}
              onChange={e => edit({ layout: { ...theme.layout, widgets:
                e.target.checked ? [...layout.widgets,id] : layout.widgets.filter(item => item !== id),
                widgetPositions: e.target.checked ? { ...layout.widgetPositions, [id]: currentPage } : layout.widgetPositions } })} />{widgetNames[id]}</label>
              {layout.widgets.includes(id) && <><label>所在页<select aria-label={widgetNames[id] + "所在页"} value={layout.widgetPositions[id] ?? 0}
                onChange={event => {
                  const page = Number(event.target.value);
                  setHomePage(page);
                  edit({ layout: { ...theme.layout, widgetPositions: { ...layout.widgetPositions, [id]: page } } });
                }}>{pages.map((_,index) => <option key={index} value={index}>第 {index + 1} 页</option>)}</select></label>
                <label>格位<select aria-label={widgetNames[id] + "格位"} value={layout.tileCells.widgets[id]
                  ? layout.tileCells.widgets[id].row * 4 + layout.tileCells.widgets[id].column : ""}
                  onChange={event => {
                    const changed = { ...layout.tileCells.widgets };
                    if (event.target.value !== "") {
                      const index = Number(event.target.value);
                      changed[id] = { row: Math.floor(index / 4), column: index % 4 };
                    } else delete changed[id];
                    setHomePage(layout.widgetPositions[id] ?? 0);
                    setPage("home");
                    edit({ layout: { ...theme.layout, tileCells: { ...layout.tileCells, widgets: changed } } });
                  }}>
                  <option value="">自动</option>
                  {Array.from({ length: launcherRows(layout.columns, pages, layout.widgets, layout.widgetPositions, layout.tileCells).rows }, (_, row) =>
                    Array.from({ length: Math.max(layout.columns - widgetColumns(id, layout.columns) + 1, (layout.tileCells.widgets[id]?.column ?? 0) + 1) },
                      (_, column) => <option key={row * 4 + column} value={row * 4 + column}>第 {row + 1} 行 · {column + 1} 列</option>))}
                </select></label></>}
            </div>)}
          </fieldset>
        </>}
        {panel === "share" && <>
          <label>作者署名<input value={theme.author} onChange={e => edit({ author: e.target.value })} /></label>
          <label className="check"><input type="checkbox" checked={theme.remix ?? false} onChange={e => edit({ remix: e.target.checked })} /> 允许其他用户二创</label>
          <div className="actions"><button type="button" onClick={submit}><ArrowDownToLine size={17} /> 下载投稿包</button>
            {theme.bubbles && <button type="button" onClick={()=>act(()=>submitPackage(bubblePack(theme)))}>只投稿气泡</button>}
            <a href={submitUrl} target="_blank" rel="noreferrer">去 GitHub 投稿 <ArrowUpRight size={15} /></a></div>
          <p className="hint">主题审核合入后，会显示在共享目录。</p>
        </>}
      </div>
    </div>
  </section>;
}

function UploadImage({ title, set, act }: {
  title: string; set: (value: string) => void | Promise<void>; act: (action: () => Promise<void>) => void;
}) {
  return <label className="upload-image"><ImagePlus size={16} aria-hidden="true" />{title}
    <input aria-label={title} type="file" accept="image/png,image/jpeg,image/webp" onChange={e => {
      const file = e.target.files?.[0]; e.target.value = "";
      if (file) act(async () => set(await pickImage(file)));
    }} />
  </label>;
}

createRoot(document.getElementById("root")!).render(<App />);
