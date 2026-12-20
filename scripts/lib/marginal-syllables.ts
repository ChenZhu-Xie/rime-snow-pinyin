// 保留词典中的独立鼻音与 ê，只在拼写阶段映射到各布局可用的韵码。
// 无调布局为 em 保留扩展韵键 m；带调二码布局参考清韵将 em 并入 en。
export function marginalSyllableRules(mergeEm = false): string[] {
	return [
		"xform/(^| )ê(?=\\d)/$1ei/",
		"xform/(^| )(h?)ng(?=\\d)/$1$2eng/",
		"xform/(^| )n(?=\\d)/$1en/",
		...(mergeEm
			? ["xform/(^| )m(?=\\d)/$1en/", "xform/(^| )hm(?=\\d)/$1hen/"]
			: ["xform/(^| )(h?)m(?=\\d)/$1$2em/"]),
	];
}
