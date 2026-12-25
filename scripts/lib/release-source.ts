// Actions 使用当前仓库。本地构建沿用历史默认值，也可显式指定来源。
export function releaseSourceUrl(repository = process.env.GITHUB_REPOSITORY) {
	return "https://github.com/" + (repository || "ChenZhu-Xie/rime-snow-pinyin");
}
