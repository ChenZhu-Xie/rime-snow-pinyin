"""为 GitHub Actions 构建固定版本的 Mira、librime 和 Lua 插件。"""
import os
from pathlib import Path
import shutil
import subprocess

RIME = "33e78140250125871856cdc5b42ddc6a5fcd3cd4"  # 1.17.0
LUA = "68f9c364a2d25a04c7d4794981d7c796b05ab627"
MIRA = "2de1926298536d78d803de6d07f3dbb4a1f51a3e"


def run(args, **kwargs):
    print("+", " ".join(map(str, args)), flush=True)
    return subprocess.run(list(map(str, args)), check=True, text=True, **kwargs)


def checkout(repository, commit, dest):
    assert not dest.exists(), f"Build source already exists: {dest}"
    run(["git", "init", dest])
    run(["git", "-C", dest, "remote", "add", "origin", "https://github.com/" + repository + ".git"])
    run(["git", "-C", dest, "fetch", "--depth=1", "origin", commit])
    run(["git", "-C", dest, "checkout", "--detach", "FETCH_HEAD"])
    actual = run(["git", "-C", dest, "rev-parse", "HEAD"], capture_output=True).stdout.strip()
    assert actual == commit, (repository, actual, commit)


def configure_mira(mira):
    # 只有边缘音节场景需要采集超过 Mira 默认 100 项的候选。
    collector = mira / "src/rime.cpp"
    source = collector.read_text()
    marker = "        for (int cnt = 0; cnt < 100 && api->candidate_list_next(&it); ++cnt) {"
    assert source.count(marker) == 1, "Pinned Mira candidate collector changed"
    limited = '''        const char* requested = std::getenv("MIRA_CANDIDATE_LIMIT");
        const long requested_limit = requested ? std::strtol(requested, nullptr, 10) : 100;
        const int sample_limit = requested_limit > 0 && requested_limit <= 10000
            ? static_cast<int>(requested_limit) : 100;
        for (int cnt = 0; cnt < sample_limit && api->candidate_list_next(&it); ++cnt) {'''
    collector.write_text('#include <cstdlib>\n' + source.replace(marker, limited))


def build(dest):
    work = Path(os.environ["RUNNER_TEMP"]) / "mira-build"
    work.mkdir(parents=True, exist_ok=False)
    rime, mira, prefix = work / "librime", work / "mira", work / "stage"
    checkout("rime/librime", RIME, rime)
    checkout("hchunhui/librime-lua", LUA, rime / "plugins/lua")
    checkout("rimeinn/mira", MIRA, mira)
    cmake = work / "rime-build"
    run(["cmake", "-S", rime, "-B", cmake, "-G", "Ninja", "-DCMAKE_BUILD_TYPE=Release",
         "-DCMAKE_INSTALL_PREFIX=" + str(prefix), "-DCMAKE_INSTALL_LIBDIR=lib", "-DBUILD_TEST=OFF",
         "-DBUILD_MERGED_PLUGINS=ON", "-DENABLE_EXTERNAL_PLUGINS=OFF", "-DLUA_VERSION=lua5.4"])
    run(["cmake", "--build", cmake, "--parallel", "2"])
    run(["cmake", "--install", cmake])
    configure_mira(mira)
    env = {**os.environ, "PKG_CONFIG_PATH": str(prefix / "lib/pkgconfig")}
    found = run(["pkg-config", "--modversion", "rime"], env=env, capture_output=True).stdout.strip()
    assert found == "1.17.0", found
    run(["meson", "setup", work / "mira-build", mira, "--buildtype=release", "--prefix=" + str(prefix)], env=env)
    run(["meson", "compile", "-C", work / "mira-build", "-j", "2"], env=env)
    run(["meson", "install", "-C", work / "mira-build"], env=env)
    dest.mkdir()
    shutil.copy2(prefix / "bin/mira", dest / "mira")
    # 仅携带运行所需的共享库。多个方案任务在同一 Ubuntu 镜像中使用相同的内核。
    lib = dest / "lib"
    lib.mkdir()
    env = {**os.environ, "LD_LIBRARY_PATH": str(prefix / "lib")}
    linked = run(["ldd", dest / "mira"], env=env, capture_output=True).stdout
    for line in linked.splitlines():
        parts = line.split()
        if len(parts) < 3 or parts[1] != "=>":
            continue
        name, path = parts[0], Path(parts[2])
        if name.startswith(("libc.", "libm.", "libdl.", "librt.", "libpthread.")):
            continue
        if name.startswith("librime.so"):
            assert path.resolve().is_relative_to(prefix), path
        shutil.copy2(path, lib / name)
    assert list(lib.glob("librime.so*"))


if __name__ == "__main__":
    build(Path("runtime").resolve())
