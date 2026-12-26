// 三套 21×26 的连接字和读音。优先组由 buckets 指定，后备字限定在词表中。
import type { SchemeId } from "./extra-codes";
export type Role = { char: string; side: "pre" | "post"; readings: string[] };
export type Key = {
	default: string;
	roles: Role[];
	fallbackRoles?: Role[];
	ordered?: boolean;
	buckets?: string[][];
	singleOnly?: boolean;
};
const common: Record<string, Key> = {
	"[": {
		default: "是",
		ordered: true,
		singleOnly: true,
		roles: [
			{ char: "是", side: "post", readings: ["shi4"] },
			{ char: "上", side: "post", readings: ["shang4"] },
		],
	},
};
export const settings: {
	candidateLimit: number;
	schemas: Record<string, { layout: SchemeId; keys: Record<string, Key> }>;
} = {
	candidateLimit: 6,
	schemas: {
		snow_hedao: {
			layout: "rc26-shape",
			keys: {
				...common,
				b: {
					default: "不",
					buckets: [["别"]],
					roles: [{ char: "别", side: "post", readings: ["bie2"] }],
					fallbackRoles: [
						{ char: "步", side: "post", readings: ["bu4"] },
						{ char: "部", side: "post", readings: ["bu4"] },
						{ char: "不", side: "post", readings: ["bu4"] },
					],
				},
				c: {
					default: "从",
					buckets: [],
					roles: [],
					fallbackRoles: [
						{ char: "存", side: "post", readings: ["cun2"] },
						{ char: "材", side: "post", readings: ["cai2"] },
						{ char: "次", side: "post", readings: ["ci4"] },
					],
				},
				d: {
					default: "地",
					buckets: [["多"]],
					roles: [{ char: "多", side: "post", readings: ["duo1"] }],
					fallbackRoles: [
						{ char: "到", side: "post", readings: ["dao4"] },
						{ char: "地", side: "post", readings: ["de5", "di4"] },
					],
				},
				f: {
					default: "去",
					buckets: [["且", "前", "非"]],
					roles: [
						{ char: "且", side: "post", readings: ["qie3"] },
						{ char: "前", side: "post", readings: ["qian2"] },
						{ char: "非", side: "post", readings: ["fei1"] },
					],
					fallbackRoles: [
						{ char: "权", side: "post", readings: ["quan2"] },
						{ char: "去", side: "post", readings: ["qu4"] },
					],
				},
				g: {
					default: "过",
					buckets: [["该", "过"]],
					roles: [
						{ char: "该", side: "post", readings: ["gai1"] },
						{ char: "过", side: "post", readings: ["guo4", "guo5"] },
					],
					fallbackRoles: [
						{ char: "个", side: "post", readings: ["ge4", "ge5"] },
						{ char: "给", side: "post", readings: ["gei3"] },
						{ char: "高", side: "post", readings: ["gao1"] },
					],
				},
				h: {
					default: "后",
					buckets: [["后"]],
					roles: [{ char: "后", side: "post", readings: ["hou4"] }],
					fallbackRoles: [
						{ char: "会", side: "post", readings: ["hui4"] },
						{ char: "坏", side: "post", readings: ["huai4"] },
					],
				},
				j: {
					default: "就",
					buckets: [["较", "而"]],
					roles: [
						{ char: "较", side: "post", readings: ["jiao4"] },
						{ char: "而", side: "post", readings: ["er2"] },
					],
					fallbackRoles: [
						{ char: "件", side: "post", readings: ["jian4"] },
						{ char: "家", side: "post", readings: ["jia1"] },
						{ char: "就", side: "post", readings: ["jiu4"] },
					],
				},
				k: {
					default: "可",
					buckets: [],
					roles: [],
					fallbackRoles: [
						{ char: "开", side: "post", readings: ["kai1"] },
						{ char: "看", side: "post", readings: ["kan4"] },
						{ char: "可", side: "post", readings: ["ke3"] },
					],
				},
				l: {
					default: "来",
					buckets: [["来"]],
					roles: [{ char: "来", side: "post", readings: ["lai2"] }],
					fallbackRoles: [
						{ char: "里", side: "post", readings: ["li3"] },
						{ char: "量", side: "post", readings: ["liang2", "liang4"] },
					],
				},
				m: {
					default: "们",
					buckets: [],
					roles: [],
					fallbackRoles: [
						{ char: "门", side: "post", readings: ["men2"] },
						{ char: "面", side: "post", readings: ["mian4"] },
						{ char: "们", side: "post", readings: ["men5"] },
					],
				},
				n: {
					default: "内",
					buckets: [["能"]],
					roles: [{ char: "能", side: "post", readings: ["neng2"] }],
					fallbackRoles: [
						{ char: "你", side: "post", readings: ["ni3"] },
						{ char: "内", side: "post", readings: ["nei4"] },
					],
				},
				p: {
					default: "凭",
					buckets: [],
					roles: [],
					fallbackRoles: [
						{ char: "品", side: "post", readings: ["pin3"] },
						{ char: "片", side: "post", readings: ["pian4"] },
						{ char: "配", side: "post", readings: ["pei4"] },
					],
				},
				q: {
					default: "中",
					buckets: [["中"]],
					roles: [{ char: "中", side: "post", readings: ["zhong1"] }],
					fallbackRoles: [
						{ char: "着", side: "post", readings: ["zhao2", "zhe5", "zhuo2"] },
						{ char: "中", side: "post", readings: ["zhong4"] },
					],
				},
				r: {
					default: "让",
					buckets: [],
					roles: [],
					fallbackRoles: [
						{ char: "人", side: "post", readings: ["ren2"] },
						{ char: "让", side: "post", readings: ["rang4"] },
					],
				},
				s: {
					default: "所",
					buckets: [],
					roles: [],
					fallbackRoles: [
						{ char: "素", side: "post", readings: ["su4"] },
						{ char: "色", side: "post", readings: ["se4"] },
						{ char: "送", side: "post", readings: ["song4"] },
						{ char: "速", side: "post", readings: ["su4"] },
						{ char: "所", side: "post", readings: ["suo3"] },
					],
				},
				t: {
					default: "他",
					buckets: [["他"]],
					roles: [{ char: "他", side: "post", readings: ["ta1"] }],
					fallbackRoles: [
						{ char: "体", side: "post", readings: ["ti3"] },
						{ char: "厅", side: "post", readings: ["ting1"] },
						{ char: "同", side: "post", readings: ["tong2"] },
						{ char: "天", side: "post", readings: ["tian1"] },
					],
				},
				v: {
					default: "时",
					ordered: true,
					roles: [
						{ char: "时", side: "post", readings: ["shi2"] },
						{ char: "是", side: "post", readings: ["shi4"] },
					],
					fallbackRoles: [
						{ char: "生", side: "post", readings: ["sheng1"] },
						{ char: "识", side: "post", readings: ["shi2"] },
					],
				},
				w: {
					default: "有",
					buckets: [["愿", "有"], ["要"]],
					roles: [
						{ char: "愿", side: "post", readings: ["yuan4"] },
						{ char: "有", side: "post", readings: ["you3"] },
						{ char: "要", side: "post", readings: ["yao4"] },
					],
					fallbackRoles: [{ char: "用", side: "post", readings: ["yong4"] }],
				},
				x: {
					default: "超",
					buckets: [["除"]],
					roles: [{ char: "除", side: "post", readings: ["chu2"] }],
					fallbackRoles: [
						{ char: "出", side: "post", readings: ["chu1"] },
						{ char: "成", side: "post", readings: ["cheng2"] },
					],
				},
				y: {
					default: "我",
					buckets: [["外", "未", "些", "先"], ["为"]],
					roles: [
						{ char: "外", side: "post", readings: ["wai4"] },
						{ char: "未", side: "post", readings: ["wei4"] },
						{ char: "些", side: "post", readings: ["xie1"] },
						{ char: "先", side: "post", readings: ["xian1"] },
						{ char: "为", side: "post", readings: ["wei2", "wei4"] },
					],
					fallbackRoles: [
						{ char: "下", side: "post", readings: ["xia4"] },
						{ char: "我", side: "post", readings: ["wo3"] },
					],
				},
				z: {
					default: "再",
					buckets: [["最"]],
					roles: [{ char: "最", side: "post", readings: ["zui4"] }],
					fallbackRoles: [
						{ char: "在", side: "post", readings: ["zai4"] },
						{ char: "再", side: "post", readings: ["zai4"] },
					],
				},
			},
		},
		snow_hepin: {
			layout: "rc26-tone",
			keys: {
				...common,
				b: {
					default: "不",
					buckets: [["便", "别"]],
					roles: [
						{ char: "便", side: "post", readings: ["bian4"] },
						{ char: "别", side: "post", readings: ["bie2"] },
					],
					fallbackRoles: [
						{ char: "板", side: "post", readings: ["ban3"] },
						{ char: "不", side: "post", readings: ["bu4"] },
					],
				},
				c: {
					default: "从",
					buckets: [],
					roles: [],
					fallbackRoles: [
						{ char: "存", side: "post", readings: ["cun2"] },
						{ char: "材", side: "post", readings: ["cai2"] },
						{ char: "次", side: "post", readings: ["ci4"] },
					],
				},
				d: {
					default: "到",
					buckets: [["多"]],
					roles: [{ char: "多", side: "post", readings: ["duo1"] }],
					fallbackRoles: [
						{ char: "定", side: "post", readings: ["ding4"] },
						{ char: "到", side: "post", readings: ["dao4"] },
					],
				},
				f: {
					default: "去",
					buckets: [["且", "前", "非"]],
					roles: [
						{ char: "且", side: "post", readings: ["qie3"] },
						{ char: "前", side: "post", readings: ["qian2"] },
						{ char: "非", side: "post", readings: ["fei1"] },
					],
					fallbackRoles: [
						{ char: "权", side: "post", readings: ["quan2"] },
						{ char: "去", side: "post", readings: ["qu4"] },
					],
				},
				g: {
					default: "过",
					buckets: [["该", "过"]],
					roles: [
						{ char: "该", side: "post", readings: ["gai1"] },
						{ char: "过", side: "post", readings: ["guo4", "guo5"] },
					],
					fallbackRoles: [
						{ char: "个", side: "post", readings: ["ge4", "ge5"] },
						{ char: "给", side: "post", readings: ["gei3"] },
						{ char: "高", side: "post", readings: ["gao1"] },
					],
				},
				h: {
					default: "后",
					buckets: [["后"]],
					roles: [{ char: "后", side: "post", readings: ["hou4"] }],
					fallbackRoles: [
						{ char: "会", side: "post", readings: ["hui4"] },
						{ char: "坏", side: "post", readings: ["huai4"] },
					],
				},
				j: {
					default: "就",
					buckets: [["较", "而"]],
					roles: [
						{ char: "较", side: "post", readings: ["jiao4"] },
						{ char: "而", side: "post", readings: ["er2"] },
					],
					fallbackRoles: [
						{ char: "件", side: "post", readings: ["jian4"] },
						{ char: "家", side: "post", readings: ["jia1"] },
						{ char: "就", side: "post", readings: ["jiu4"] },
					],
				},
				k: {
					default: "可",
					buckets: [],
					roles: [],
					fallbackRoles: [
						{ char: "开", side: "post", readings: ["kai1"] },
						{ char: "看", side: "post", readings: ["kan4"] },
						{ char: "可", side: "post", readings: ["ke3"] },
					],
				},
				l: {
					default: "来",
					buckets: [["来"]],
					roles: [{ char: "来", side: "post", readings: ["lai2"] }],
					fallbackRoles: [
						{ char: "里", side: "post", readings: ["li3"] },
						{ char: "量", side: "post", readings: ["liang2", "liang4"] },
					],
				},
				m: {
					default: "吗",
					buckets: [["们"], ["没"]],
					roles: [
						{ char: "们", side: "post", readings: ["men5"] },
						{ char: "没", side: "post", readings: ["mei2"] },
					],
					fallbackRoles: [
						{ char: "门", side: "post", readings: ["men2"] },
						{ char: "面", side: "post", readings: ["mian4"] },
					],
				},
				n: {
					default: "内",
					buckets: [["能"]],
					roles: [{ char: "能", side: "post", readings: ["neng2"] }],
					fallbackRoles: [
						{ char: "你", side: "post", readings: ["ni3"] },
						{ char: "内", side: "post", readings: ["nei4"] },
					],
				},
				p: {
					default: "凭",
					buckets: [],
					roles: [],
					fallbackRoles: [
						{ char: "品", side: "post", readings: ["pin3"] },
						{ char: "片", side: "post", readings: ["pian4"] },
						{ char: "配", side: "post", readings: ["pei4"] },
					],
				},
				q: {
					default: "中",
					buckets: [["中", "这"]],
					roles: [
						{ char: "中", side: "post", readings: ["zhong1"] },
						{ char: "这", side: "post", readings: ["zhe4"] },
					],
					fallbackRoles: [
						{ char: "着", side: "post", readings: ["zhao2", "zhe5", "zhuo2"] },
						{ char: "中", side: "post", readings: ["zhong4"] },
					],
				},
				r: {
					default: "让",
					buckets: [],
					roles: [],
					fallbackRoles: [
						{ char: "人", side: "post", readings: ["ren2"] },
						{ char: "让", side: "post", readings: ["rang4"] },
					],
				},
				s: {
					default: "所",
					buckets: [],
					roles: [],
					fallbackRoles: [
						{ char: "素", side: "post", readings: ["su4"] },
						{ char: "色", side: "post", readings: ["se4"] },
						{ char: "送", side: "post", readings: ["song4"] },
						{ char: "速", side: "post", readings: ["su4"] },
						{ char: "所", side: "post", readings: ["suo3"] },
					],
				},
				t: {
					default: "他",
					buckets: [["挺"], ["他"]],
					roles: [
						{ char: "挺", side: "post", readings: ["ting3"] },
						{ char: "他", side: "post", readings: ["ta1"] },
					],
					fallbackRoles: [
						{ char: "体", side: "post", readings: ["ti3"] },
						{ char: "厅", side: "post", readings: ["ting1"] },
						{ char: "同", side: "post", readings: ["tong2"] },
						{ char: "天", side: "post", readings: ["tian1"] },
					],
				},
				v: {
					default: "时",
					ordered: true,
					roles: [
						{ char: "时", side: "post", readings: ["shi2"] },
						{ char: "是", side: "post", readings: ["shi4"] },
					],
					fallbackRoles: [
						{ char: "生", side: "post", readings: ["sheng1"] },
						{ char: "识", side: "post", readings: ["shi2"] },
					],
				},
				w: {
					default: "有",
					buckets: [["有", "要"]],
					roles: [
						{ char: "有", side: "post", readings: ["you3"] },
						{ char: "要", side: "post", readings: ["yao4"] },
					],
					fallbackRoles: [{ char: "用", side: "post", readings: ["yong4"] }],
				},
				x: {
					default: "超",
					buckets: [["除"]],
					roles: [{ char: "除", side: "post", readings: ["chu2"] }],
					fallbackRoles: [
						{ char: "出", side: "post", readings: ["chu1"] },
						{ char: "成", side: "post", readings: ["cheng2"] },
					],
				},
				y: {
					default: "我",
					buckets: [["外", "未", "些", "想"]],
					roles: [
						{ char: "外", side: "post", readings: ["wai4"] },
						{ char: "未", side: "post", readings: ["wei4"] },
						{ char: "些", side: "post", readings: ["xie1"] },
						{ char: "想", side: "post", readings: ["xiang3"] },
					],
					fallbackRoles: [
						{ char: "为", side: "post", readings: ["wei2", "wei4"] },
						{ char: "我", side: "post", readings: ["wo3"] },
					],
				},
				z: {
					default: "再",
					buckets: [["最"]],
					roles: [{ char: "最", side: "post", readings: ["zui4"] }],
					fallbackRoles: [
						{ char: "在", side: "post", readings: ["zai4"] },
						{ char: "再", side: "post", readings: ["zai4"] },
					],
				},
			},
		},
		snow_huandao: {
			layout: "huandao",
			keys: {
				...common,
				b: {
					default: "不",
					buckets: [["不", "别"]],
					roles: [
						{ char: "不", side: "post", readings: ["bu4"] },
						{ char: "别", side: "post", readings: ["bie2"] },
					],
					fallbackRoles: [{ char: "部", side: "post", readings: ["bu4"] }],
				},
				c: {
					default: "从",
					buckets: [],
					roles: [],
					fallbackRoles: [
						{ char: "次", side: "post", readings: ["ci4"] },
						{ char: "色", side: "post", readings: ["se4"] },
						{ char: "从", side: "post", readings: ["cong2"] },
					],
				},
				d: {
					default: "到",
					buckets: [["多"]],
					roles: [{ char: "多", side: "post", readings: ["duo1"] }],
					fallbackRoles: [
						{ char: "度", side: "post", readings: ["du4"] },
						{ char: "到", side: "post", readings: ["dao4"] },
					],
				},
				f: {
					default: "非",
					buckets: [["非"]],
					roles: [{ char: "非", side: "post", readings: ["fei1"] }],
					fallbackRoles: [
						{ char: "发", side: "post", readings: ["fa1", "fa4"] },
						{ char: "方", side: "post", readings: ["fang1"] },
					],
				},
				g: {
					default: "过",
					buckets: [["个", "过"]],
					roles: [
						{ char: "个", side: "post", readings: ["ge4", "ge5"] },
						{ char: "过", side: "post", readings: ["guo4", "guo5"] },
					],
					fallbackRoles: [
						{ char: "工", side: "post", readings: ["gong1"] },
						{ char: "给", side: "post", readings: ["gei3"] },
						{ char: "高", side: "post", readings: ["gao1"] },
					],
				},
				h: {
					default: "后",
					buckets: [["后"]],
					roles: [{ char: "后", side: "post", readings: ["hou4"] }],
					fallbackRoles: [{ char: "会", side: "post", readings: ["hui4"] }],
				},
				j: {
					default: "就",
					buckets: [["经", "较"]],
					roles: [
						{ char: "经", side: "post", readings: ["jing1"] },
						{ char: "较", side: "post", readings: ["jiao4"] },
					],
					fallbackRoles: [
						{ char: "件", side: "post", readings: ["jian4"] },
						{ char: "家", side: "post", readings: ["jia1"] },
						{ char: "就", side: "post", readings: ["jiu4"] },
					],
				},
				k: {
					default: "中",
					buckets: [["这"]],
					roles: [{ char: "这", side: "post", readings: ["zhe4"] }],
					fallbackRoles: [
						{ char: "着", side: "post", readings: ["zhao2", "zhe5", "zhuo2"] },
						{ char: "中", side: "post", readings: ["zhong1", "zhong4"] },
					],
				},
				l: {
					default: "来",
					buckets: [["来"]],
					roles: [{ char: "来", side: "post", readings: ["lai2"] }],
					fallbackRoles: [
						{ char: "力", side: "post", readings: ["li4"] },
						{ char: "量", side: "post", readings: ["liang2", "liang4"] },
					],
				},
				m: {
					default: "们",
					buckets: [["们"], ["没"]],
					roles: [
						{ char: "们", side: "post", readings: ["men5"] },
						{ char: "没", side: "post", readings: ["mei2"] },
					],
					fallbackRoles: [{ char: "面", side: "post", readings: ["mian4"] }],
				},
				n: {
					default: "内",
					buckets: [["能"]],
					roles: [{ char: "能", side: "post", readings: ["neng2"] }],
					fallbackRoles: [
						{ char: "年", side: "post", readings: ["nian2"] },
						{ char: "内", side: "post", readings: ["nei4"] },
					],
				},
				p: {
					default: "可",
					buckets: [],
					roles: [],
					fallbackRoles: [
						{ char: "看", side: "post", readings: ["kan4"] },
						{ char: "可", side: "post", readings: ["ke3"] },
					],
				},
				q: {
					default: "去",
					buckets: [["且", "前"]],
					roles: [
						{ char: "且", side: "post", readings: ["qie3"] },
						{ char: "前", side: "post", readings: ["qian2"] },
					],
					fallbackRoles: [
						{ char: "期", side: "post", readings: ["qi1"] },
						{ char: "去", side: "post", readings: ["qu4"] },
					],
				},
				r: {
					default: "让",
					buckets: [["而"]],
					roles: [{ char: "而", side: "post", readings: ["er2"] }],
					fallbackRoles: [
						{ char: "人", side: "post", readings: ["ren2"] },
						{ char: "让", side: "post", readings: ["rang4"] },
					],
				},
				s: {
					default: "时",
					ordered: true,
					roles: [
						{ char: "时", side: "post", readings: ["shi2"] },
						{ char: "是", side: "post", readings: ["shi4"] },
					],
					fallbackRoles: [
						{ char: "生", side: "post", readings: ["sheng1"] },
						{ char: "说", side: "post", readings: ["shuo1"] },
					],
				},
				t: {
					default: "他",
					buckets: [["挺"]],
					roles: [{ char: "挺", side: "post", readings: ["ting3"] }],
					fallbackRoles: [
						{ char: "体", side: "post", readings: ["ti3"] },
						{ char: "天", side: "post", readings: ["tian1"] },
						{ char: "他", side: "post", readings: ["ta1"] },
					],
				},
				v: {
					default: "出",
					buckets: [["除"]],
					roles: [{ char: "除", side: "post", readings: ["chu2"] }],
					fallbackRoles: [
						{ char: "成", side: "post", readings: ["cheng2"] },
						{ char: "出", side: "post", readings: ["chu1"] },
					],
				},
				w: {
					default: "外",
					buckets: [["为", "未"], ["我"]],
					roles: [
						{ char: "为", side: "post", readings: ["wei2", "wei4"] },
						{ char: "未", side: "post", readings: ["wei4"] },
						{ char: "我", side: "post", readings: ["wo3"] },
					],
					fallbackRoles: [
						{ char: "位", side: "post", readings: ["wei4"] },
						{ char: "外", side: "post", readings: ["wai4"] },
					],
				},
				x: {
					default: "想",
					buckets: [["些", "先", "须"]],
					roles: [
						{ char: "些", side: "post", readings: ["xie1"] },
						{ char: "先", side: "post", readings: ["xian1"] },
						{ char: "须", side: "post", readings: ["xu1"] },
					],
					fallbackRoles: [
						{ char: "行", side: "post", readings: ["xing2"] },
						{ char: "想", side: "post", readings: ["xiang3"] },
					],
				},
				y: {
					default: "由",
					buckets: [["有", "由", "要"]],
					roles: [
						{ char: "有", side: "post", readings: ["you3"] },
						{ char: "由", side: "post", readings: ["you2"] },
						{ char: "要", side: "post", readings: ["yao4"] },
					],
					fallbackRoles: [{ char: "用", side: "post", readings: ["yong4"] }],
				},
				z: {
					default: "在",
					buckets: [["再", "在"]],
					roles: [
						{ char: "再", side: "post", readings: ["zai4"] },
						{ char: "在", side: "post", readings: ["zai4"] },
					],
					fallbackRoles: [
						{ char: "子", side: "post", readings: ["zi3", "zi5"] },
					],
				},
			},
		},
	},
};
