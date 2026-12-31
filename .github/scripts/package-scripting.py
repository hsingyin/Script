import json
import re
import sys
import unicodedata
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


MAX_PROJECT_SIZE = 20 * 1024 * 1024
SLUG = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")
VERSION = re.compile(r"(?:0|[1-9][0-9]*)(?:\.(?:0|[1-9][0-9]*)){2}")
PACKAGE_STEMS = {
    "agyresets": "AgyResets",
    "ai-relay-usage": "AIRelayUsage",
    "dmit": "DMIT",
}


def unique_fields(pairs):
    fields = {}
    for key, value in pairs:
        if key in fields:
            raise ValueError(f"JSON 字段重复：{key}")
        fields[key] = value
    return fields


def invalid_constant(value):
    raise ValueError(f"无效 JSON 常量：{value}")


def read_json(path):
    try:
        return json.loads(path.read_text(encoding="utf-8"),
                          object_pairs_hook=unique_fields, parse_constant=invalid_constant)
    except ValueError as error:
        raise ValueError(f"{path}：{error}") from error


def read_manifest(root):
    manifest = read_json(root / "scripting-repo.json")
    if not isinstance(manifest, dict) or type(manifest.get("schemaVersion")) is not int or manifest["schemaVersion"] != 1:
        raise ValueError("scripting-repo.json 的 schemaVersion 必须为 1")
    scripts = manifest.get("scripts")
    if not isinstance(scripts, list) or not scripts:
        raise ValueError("scripting-repo.json 的 scripts 必须是非空数组")

    projects = {path.parent.relative_to(root).as_posix()
                for path in (root / "Scripting").glob("*/script.json")}
    entries = {}
    for item in scripts:
        if not isinstance(item, dict):
            raise ValueError("scripts 的每个条目必须是 JSON 对象")
        slug, path = item.get("slug"), item.get("path")
        if not isinstance(slug, str) or not 2 <= len(slug) <= 48 or not SLUG.fullmatch(slug) or slug in entries:
            raise ValueError(f"无效或重复的 slug：{slug!r}")
        if not isinstance(path, str) or path not in projects:
            raise ValueError(f"{slug} 的项目路径无效或重复：{path!r}")
        projects.remove(path)
        entries[slug] = root / path
    if projects:
        raise ValueError(f"未登记的 Scripting 项目：{', '.join(sorted(projects))}")
    return entries


def project_files(project):
    files = {}
    seen = set()
    total_size = 0
    for path in sorted(project.rglob("*")):
        name = path.relative_to(project).as_posix()
        key = unicodedata.normalize("NFC", name).casefold()
        if path.is_symlink() or "\\" in name or key in seen:
            raise ValueError(f"不安全或冲突的项目路径：{path}")
        seen.add(key)
        if path.is_dir():
            continue
        if not path.is_file():
            raise ValueError(f"项目中包含非常规文件：{path}")
        total_size += path.stat().st_size
        if total_size > MAX_PROJECT_SIZE:
            raise ValueError(f"项目超过 20 MiB：{project}")
        data = path.read_bytes()
        if data.startswith(b"version https://git-lfs.github.com/spec/v1\n"):
            raise ValueError(f"项目中包含未下载的 Git LFS 文件：{path}")
        files[name] = data
    return files


def package(project, archive):
    if project.is_symlink():
        raise ValueError(f"项目目录不能是符号链接：{project}")
    files = project_files(project)
    metadata = read_json(project / "script.json")
    if not isinstance(metadata, dict) or metadata.get("name") != project.name:
        raise ValueError(f"{project}/script.json 的 name 必须与目录名相同")
    for field in ("icon", "color", "version"):
        value = metadata.get(field)
        if not isinstance(value, str) or not value.strip():
            raise ValueError(f"{project}/script.json 缺少有效的 {field}")
    if not VERSION.fullmatch(metadata["version"]):
        raise ValueError(f"{project}/script.json 的 version 必须为 X.Y.Z")
    entry = metadata.get("entry", "index.tsx")
    if not isinstance(entry, str) or entry not in files:
        raise ValueError(f"{project} 缺少入口文件：{entry!r}")

    with ZipFile(archive, "x") as output:
        for name, data in files.items():
            member = ZipInfo(name)
            member.create_system = 3
            member.external_attr = 0o100644 << 16
            output.writestr(member, data, compress_type=ZIP_DEFLATED)
    with ZipFile(archive) as output:
        if output.namelist() != list(files) or any(output.read(name) != data for name, data in files.items()):
            raise ValueError(f"发布包校验失败：{archive}")
    print(f"{archive.name} · {metadata['version']}")


if __name__ == "__main__":
    projects = read_manifest(Path(__file__).resolve().parents[2])
    output_dir = Path(sys.argv[1])
    output_dir.mkdir()
    filenames = set()
    for slug, project in sorted(projects.items()):
        stem = PACKAGE_STEMS.get(slug) or "".join(part.capitalize() for part in slug.split("-"))
        filename = f"{stem}.scripting"
        if filename.casefold() in filenames:
            raise ValueError(f"发布包文件名冲突：{filename}")
        filenames.add(filename.casefold())
        package(project, output_dir / filename)
