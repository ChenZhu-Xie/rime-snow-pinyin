import { readFileSync } from "node:fs";
import { Resvg } from "@resvg/resvg-js";
import UPNG from "upng-js";
import { rootPath } from "../lib/paths";
import { huandaoAuxiliaryInk, huandaoToneFill } from "../lib/toned-colors";
import { rainbow } from "./palette";
import type { Config, KeyInfo } from "./types";

export type TonedSchema = "snow_liandao" | "snow_huandao";
interface InkLabel {
	text: string;
	color: string;
}
export interface TonedKeyAppearance {
	key: string;
	background: string;
	border: string;
	ink: string;
	tones?: string;
	initials: InkLabel[];
	finals: InkLabel[];
	auxiliary: Partial<
		Record<"stroke" | "single-root" | "double-root", InkLabel>
	>;
}
const unescape = (text: string) =>
	text
		.replaceAll("&lt;", "<")
		.replaceAll("&gt;", ">")
		.replaceAll("&quot;", '"')
		.replaceAll("&apos;", "'")
		.replaceAll("&amp;", "&");
const escape = (text: string) =>
	text
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;");
const attribute = (text: string, name: string) =>
	text.match(new RegExp(`(?:^|\\s)${name}="([^"]*)"`))?.[1];
const appearances = new Map<TonedSchema, Map<string, TonedKeyAppearance>>();
const keycapFontFamily = "Microsoft YaHei UI, Noto Sans CJK SC, sans-serif";

// 消费本仓库生成的 SVG 合同，不把手机键位、颜色或读音再抄成第二份配置。
function readAppearances(schema: TonedSchema) {
	const cached = appearances.get(schema);
	if (cached) return cached;
	const svg = readFileSync(
		rootPath("lua/snow/keymaps", `${schema}.svg`),
		"utf8",
	);
	const keys = new Map<string, TonedKeyAppearance>();
	for (const group of svg.matchAll(
		/<g data-key="([A-Z])"[^>]*>([\s\S]*?)(?=<g data-key=|<text x="24" y="535")/gu,
	)) {
		const [, key, body] = group;
		const rect =
			body.match(/<rect\b[^>]*fill="#[a-fA-F0-9]{6}"[^>]*>/u)?.[0] ?? "";
		const result: TonedKeyAppearance = {
			key,
			background: attribute(rect, "fill") ?? "",
			border: attribute(rect, "stroke") ?? "",
			ink: "",
			initials: [],
			finals: [],
			auxiliary: {},
		};
		for (const [, attrs, encoded] of body.matchAll(
			/<text\b([^>]*)>([^<]*)<\/text>/gu,
		)) {
			const label = {
				text: unescape(encoded),
				color: attribute(attrs, "fill") ?? "",
			};
			if (attribute(attrs, "data-key-label") === "true")
				result.ink = label.color;
			else if (attribute(attrs, "data-final")) result.finals.push(label);
			else if (attribute(attrs, "data-tones"))
				result.tones = attribute(attrs, "data-tones");
			else if (attribute(attrs, "data-aux-kind")) {
				const kind = attribute(
					attrs,
					"data-aux-kind",
				) as keyof typeof result.auxiliary;
				if (["stroke", "single-root", "double-root"].includes(kind))
					result.auxiliary[kind] = label;
			} else if (
				attribute(attrs, "text-decoration") === "underline" ||
				attribute(attrs, "font-style") === "italic"
			)
				result.initials.push(label);
		}
		if (
			![
				result.background,
				result.border,
				result.ink,
				...[
					...result.initials,
					...result.finals,
					...Object.values(result.auxiliary),
				].map((label) => label.color),
			].every((color) => /^#[0-9a-f]{6}$/iu.test(color)) ||
			(!result.tones && !result.auxiliary.stroke) ||
			(!!result.auxiliary.stroke &&
				(!result.auxiliary["single-root"] || !result.auxiliary["double-root"]))
		)
			throw new Error(`${schema}/${key} 桌面键位图缺少完整语义`);
		keys.set(key, result);
	}
	if (keys.size !== 26)
		throw new Error(`${schema} 桌面键位图应含 26 键，实际 ${keys.size}`);
	appearances.set(schema, keys);
	return keys;
}

function mix(color: string, target: string, ratio: number) {
	const a = color.slice(1).match(/../g)!,
		b = target.slice(1).match(/../g)!;
	return `#${a
		.map((channel, index) =>
			Math.round(
				Number.parseInt(channel, 16) * (1 - ratio) +
					Number.parseInt(b[index], 16) * ratio,
			)
				.toString(16)
				.padStart(2, "0"),
		)
		.join("")}`;
}

const finalFontSize = (label: string, count: number) =>
	Math.min(count > 1 ? 16 : 18, 122 / Math.max(1, [...label].length * 0.61));
const finalBounds = new Map<
	string,
	{ x: number; y: number; width: number; height: number }
>();

function finalTextBounds(label: string, size: number) {
	const fingerprint = JSON.stringify([label, size]);
	if (!finalBounds.has(fingerprint)) {
		// 一次加载字体并把全部韵母转成轮廓，随后测量轮廓不再扫描系统字体。
		const requests = new Map<string, { text: string; size: number }>();
		for (const schema of ["snow_liandao", "snow_huandao"] as const)
			for (const model of readAppearances(schema).values())
				for (const final of model.finals) {
					const size = finalFontSize(final.text, model.finals.length);
					requests.set(JSON.stringify([final.text, size]), {
						text: final.text,
						size,
					});
				}
		const entries = [...requests.entries()];
		const outlines = new Resvg(
			`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200">${entries.map(([, item], index) => `<text id="measure_${index}" x="200" y="100" text-anchor="middle" font-family="${keycapFontFamily}" font-size="${item.size}" font-weight="600">${escape(item.text)}</text>`).join("")}</svg>`,
		).toString();
		for (const [, id, paths] of outlines.matchAll(
			/<g id="measure_(\d+)"[^>]*>([\s\S]*?)<\/g>/gu,
		)) {
			const bbox = new Resvg(
				`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200">${paths}</svg>`,
				{ font: { loadSystemFonts: false } },
			).getBBox();
			if (!bbox)
				throw new Error(`无法测量韵母：${entries[Number(id)][1].text}`);
			finalBounds.set(entries[Number(id)][0], {
				x: bbox.x - 200,
				y: bbox.y - 100,
				width: bbox.width,
				height: bbox.height,
			});
		}
	}
	const bounds = finalBounds.get(fingerprint);
	if (!bounds) throw new Error(`缺少韵母尺寸：${label}`);
	return bounds;
}

export function tonedKeyAppearance(
	schema: TonedSchema,
	key: string,
	dark = false,
): TonedKeyAppearance {
	const source = readAppearances(schema).get(key.toUpperCase());
	if (!source) throw new Error(`无效的带调键：${schema}/${key}`);
	const result = structuredClone(source);
	if (dark) {
		// 暗色沿用俏皮可爱的彩色键面，避免把浅色图混成灰色。
		// 五辅使用明显的浅色键面，原生字母和字根改用深色，保持对比。
		const toneColor = mix(
			rainbow[
				result.tones === "4"
					? 5
					: result.tones === "23"
						? 3
						: result.tones
							? 2
							: 6
			].dark,
			"#ffffff",
			result.tones === "4"
				? 0.06
				: result.tones === "23"
					? 0
					: result.tones
						? 0.02
						: 0,
		);
		result.background = result.auxiliary.stroke
			? mix(toneColor, "#ffffff", 0.45)
			: toneColor;
		result.border = result.auxiliary.stroke
			? "#ecd18b"
			: mix(toneColor, "#ffffff", 0.35);
		result.ink = result.auxiliary.stroke
			? "#26313b"
			: mix(result.ink, "#ffffff", 0.83);
		for (const label of result.initials)
			label.color = mix(label.color, "#ffffff", 0.83);
		// 韵组仅适量提亮，搭配深色衬底，不能再把所有韵色冲成近白色。
		for (const label of result.finals)
			label.color = mix(label.color, "#ffffff", 0.4);
		for (const label of Object.values(result.auxiliary))
			label.color = mix(label.color, "#000000", 0.5);
	}
	if (schema === "snow_huandao") {
		result.background = huandaoToneFill(
			result.tones!,
			dark,
			!!result.auxiliary.stroke,
		);
		if (result.auxiliary.stroke) {
			const inks = huandaoAuxiliaryInk[dark ? "dark" : "light"];
			result.border = "#ecd18b";
			result.ink = inks.ink;
			result.auxiliary.stroke.color = "#426b59";
			result.auxiliary["single-root"]!.color = inks.singleRoot;
			result.auxiliary["double-root"]!.color = inks.doubleRoot;
		}
	}
	return result;
}

export function keycapImageName(key: KeyInfo, dark: boolean, pressed = false) {
	if (!key.keycap || !/^[a-z]$/iu.test(key.action))
		throw new Error("语义键面必须绑定方案及原始字母");
	return `keycap_${key.keycap}_${key.action.toLowerCase()}_${dark ? "dark" : "light"}${pressed ? "_pressed" : ""}`;
}

export function renderTonedKeycap(key: KeyInfo, dark = false, pressed = false) {
	if (!key.keycap) throw new Error("缺少带调方案");
	const model = tonedKeyAppearance(key.keycap, key.action, dark);
	const jewel = key.keycap === "snow_huandao" && !!model.auxiliary.stroke;
	const background = pressed
		? dark && model.auxiliary.stroke
			? mix(model.background, "#ffffff", 0.1)
			: mix(model.background, "#000000", dark ? 0.12 : 0.08)
		: model.background;
	const text = (
		label: InkLabel,
		x: number,
		y: number,
		size: number,
		extra = "",
	) => {
		const plate = dark && /data-kind="(?:initial|zero-initial)"/u.test(extra);
		const width = label.text.length * size * 0.65 + 5;
		return `${plate ? `<rect x="${x - 2}" y="${y - size}" width="${width}" height="${size + 4}" rx="3" fill="#20252b" data-kind="initial-backdrop"/>` : ""}<text x="${x}" y="${y}" fill="${label.color}" font-size="${size}" font-weight="600" ${extra}>${escape(label.text)}</text>`;
	};
	const parts = [
		`<rect x="1" y="1" width="138" height="138" rx="7" fill="${background}" stroke="${model.border}" stroke-width="1.4"/>`,
	];
	let initialX = 8;
	for (const label of model.initials) {
		const size = label.text.includes("Ø") ? 12 : 15;
		parts.push(
			text(
				label,
				initialX,
				20,
				size,
				label.text.includes("Ø")
					? 'font-style="italic" data-kind="zero-initial"'
					: 'text-decoration="underline" data-kind="initial"',
			),
		);
		initialX += label.text.length * size * 0.6 + 5;
	}
	if (model.tones)
		parts.push(
			text(
				{
					text: model.tones === "01" ? "1/0" : [...model.tones].join("/"),
					color: jewel
						? model.ink
						: dark
							? model.auxiliary.stroke
								? "#26313b"
								: "#f0f4f8"
							: "#516068",
				},
				131,
				38,
				12,
				'text-anchor="end" data-kind="tones"',
			),
		);
	if (model.auxiliary.stroke) {
		const stroke = model.auxiliary.stroke;
		parts.push(
			`<rect x="85" y="5" width="48" height="21" rx="5" fill="#e4f1e9" stroke="#77a08c"/>`,
		);
		parts.push(
			text(stroke, 109, 20, 12, 'text-anchor="middle" data-kind="stroke"'),
		);
		if (model.auxiliary["single-root"])
			parts.push(
				text(
					model.auxiliary["single-root"],
					8,
					26,
					24,
					'data-kind="single-root"',
				),
			);
		const smallRoots = model.auxiliary["double-root"];
		if (smallRoots)
			for (const [index, entry] of smallRoots.text.split(/\s*·\s*/u).entries())
				parts.push(
					text(
						{ ...smallRoots, text: entry },
						8,
						39 + index * 11,
						10,
						'data-kind="double-root"',
					),
				);
	}
	// 左侧字根不进入中央字母区；韵母放在下方，暗色用深底保留鲜明韵组色。
	model.finals.forEach((label, index) => {
		const size = finalFontSize(label.text, model.finals.length);
		const baseline = model.finals.length === 1 ? 112 : 102 + index * 20;
		if (dark || jewel) {
			const bounds = finalTextBounds(label.text, size);
			parts.push(
				`<rect x="${70 + bounds.x - 5}" y="${baseline + bounds.y - 2}" width="${bounds.width + 10}" height="${bounds.height + 4}" rx="4" fill="${dark ? "#20252b" : "#faf6ee"}" data-kind="final-backdrop"/>`,
			);
		}
		parts.push(
			text(label, 70, baseline, size, 'text-anchor="middle" data-kind="final"'),
		);
	});
	const hint = jewel
		? model.ink
		: dark
			? model.auxiliary.stroke
				? "#394752"
				: "#edf0f4"
			: "#68717b";
	if (key.down)
		parts.push(
			text({ text: `↓${key.downLabel ?? key.down}`, color: hint }, 8, 134, 9),
		);
	parts.push(
		text(
			{
				text: `↑${key.upLabel ?? key.up ?? key.action.toUpperCase()}`,
				color: hint,
			},
			131,
			134,
			9,
			'text-anchor="end"',
		),
	);
	return `<svg xmlns="http://www.w3.org/2000/svg" width="140" height="140" data-schema="${key.keycap}" data-key="${model.key}"><g font-family="${keycapFontFamily}">${parts.join("")}</g></svg>`;
}

const imageCache = new Map<string, Record<string, Buffer>>();
export function tonedKeycapImages(
	config: Pick<Config, "keyInfos">,
	dark: boolean,
): Record<string, Buffer> {
	const keys = config.keyInfos.flat().filter((key) => key.keycap);
	if (!keys.length) return {};
	const fingerprint = JSON.stringify([keys, dark]);
	const cached = imageCache.get(fingerprint);
	if (cached) return cached;
	const images: Record<string, Buffer> = {};
	for (const pressed of [false, true]) {
		const columns = 7,
			unit = 280;
		const rows = Math.ceil(keys.length / columns);
		const body = keys
			.map(
				(key, index) =>
					`<g transform="translate(${(index % columns) * 140} ${Math.floor(index / columns) * 140})">${renderTonedKeycap(key, dark, pressed)}</g>`,
			)
			.join("");
		const atlas = new Resvg(
			`<svg xmlns="http://www.w3.org/2000/svg" width="${columns * 140}" height="${rows * 140}">${body}</svg>`,
			{ fitTo: { mode: "zoom", value: 2 } },
		).render();
		const pixels = atlas.pixels;
		keys.forEach((key, index) => {
			const rgba = new Uint8Array(unit * unit * 4);
			for (let y = 0; y < unit; y++) {
				const start =
					((Math.floor(index / columns) * unit + y) * atlas.width +
						(index % columns) * unit) *
					4;
				rgba.set(pixels.subarray(start, start + unit * 4), y * unit * 4);
			}
			images[keycapImageName(key, dark, pressed)] = Buffer.from(
				UPNG.encode([rgba.buffer], unit, unit, 0),
			);
		});
	}
	imageCache.set(fingerprint, images);
	return images;
}
