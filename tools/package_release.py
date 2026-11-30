#!/usr/bin/env python3
"""Build and verify the two current-user CEP installer ZIPs."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import stat
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
import zipfile

EXTENSION_ID = "com.moonshot.rive-ae-importer"
EXTENSION_FILES = (
    "CSXS/manifest.xml", "css/panel.css", "index.html", "js/editable-shapes.js",
    "js/i18n.js", "js/machine-rebake.js", "js/panel.js", "js/rive-track-layout.js",
    "js/theme.js", "js/timing.js", "js/transition-sequence.js", "jsx/hostscript.jsx",
    "vendor/rive.wasm",
)
PLATFORMS = {
    "macOS": ("Install-macOS.command",),
    "Windows": ("Install-Windows.cmd", "Install-Windows.ps1"),
}
GUIDES = ("INSTALL.en.md", "INSTALL.zh-CN.md")


def digest(data):
    return hashlib.sha256(data).hexdigest()


def version_of(source):
    manifest = ET.parse(source / "extension/CSXS/manifest.xml").getroot()
    version = manifest.get("ExtensionBundleVersion")
    if not re.fullmatch(r"\d+\.\d+\.\d+", version or ""):
        raise ValueError("The extension manifest needs a semantic release version")
    extensions = manifest.findall("./ExtensionList/Extension")
    if len(extensions) != 1 or extensions[0].get("Version") != version:
        raise ValueError("The extension and bundle versions differ")
    return version


def text_bytes(path, windows=False):
    content = path.read_text(encoding="utf-8").replace("\r\n", "\n").replace("\r", "\n")
    if windows:
        content = content.replace("\n", "\r\n")
    return content.encode("utf-8")


def package_files(source, platform, version):
    actual = set()
    for path in (source / "extension").rglob("*"):
        if path.is_symlink():
            raise ValueError("Extension payload contains a symlink")
        if path.is_file():
            actual.add(path.relative_to(source / "extension").as_posix())
    if actual != set(EXTENSION_FILES):
        raise ValueError("Unexpected or missing extension files: " + repr(sorted(actual ^ set(EXTENSION_FILES))))
    members = {}
    for name in EXTENSION_FILES:
        members["extension/" + EXTENSION_ID + "/" + name] = (source / "extension" / name).read_bytes()
    for name in GUIDES + PLATFORMS[platform]:
        members[name] = text_bytes(source / "packaging" / name, name.endswith((".cmd", ".ps1")))
    for name in ("LICENSE", "THIRD_PARTY_NOTICES.md"):
        members[name] = text_bytes(source / name)
    legal = source / "licenses"
    if legal.exists():
        for path in sorted(legal.rglob("*")):
            if path.is_symlink():
                raise ValueError("Legal resources contain a symlink")
            if path.is_file():
                if path.suffix.lower() not in (".txt", ".md") and not path.name.upper().startswith("LICENSE"):
                    raise ValueError("Unexpected legal resource: " + str(path.relative_to(source)))
                members[path.relative_to(source).as_posix()] = text_bytes(path)
    for name in GUIDES:
        if "v" + version not in members[name].decode("utf-8"):
            raise ValueError("Guide version does not match extension manifest: " + name)
    sums = "".join(digest(content) + "  " + name + "\n" for name, content in sorted(members.items()) if name.startswith("extension/"))
    members["PAYLOAD-SHA256SUMS"] = sums.encode("ascii")
    record = {"product": "Rive2AE Importer", "version": version, "platform": platform,
              "extensionId": EXTENSION_ID, "files": [
                  {"path": name, "bytes": len(data), "sha256": digest(data)}
                  for name, data in sorted(members.items())]}
    members["PACKAGE-MANIFEST.json"] = (json.dumps(record, indent=2, ensure_ascii=False) + "\n").encode("utf-8")
    return members


def verify_archive(archive, expected=None):
    with zipfile.ZipFile(archive) as package:
        if package.testzip() is not None:
            raise ValueError("ZIP CRC check failed")
        names = package.namelist()
        if len(names) != len(set(names)):
            raise ValueError("Duplicate archive members")
        roots = {name.split("/", 1)[0] for name in names}
        if len(roots) != 1:
            raise ValueError("Package must have one root directory")
        prefix = next(iter(roots)) + "/"
        payload = {}
        for info in package.infolist():
            name = info.filename
            relative = name[len(prefix):]
            if not relative or relative.startswith("/") or ".." in relative.split("/") or "\\" in relative:
                raise ValueError("Unsafe package member")
            if stat.S_ISLNK(info.external_attr >> 16):
                raise ValueError("Package contains a symlink")
            payload[relative] = package.read(info)
        manifest = json.loads(payload["PACKAGE-MANIFEST.json"])
        declared = {item["path"]: item for item in manifest["files"]}
        if set(payload) != set(declared) | {"PACKAGE-MANIFEST.json"}:
            raise ValueError("Package members do not match manifest")
        for name, item in declared.items():
            if item["bytes"] != len(payload[name]) or item["sha256"] != digest(payload[name]):
                raise ValueError("Package hash mismatch: " + name)
        for name in GUIDES:
            text = payload[name].decode("utf-8")
            for target in re.findall(r"\]\(([^)]+)\)", text):
                if not re.match(r"https?://", target) and target not in payload:
                    raise ValueError("Missing offline guide target: " + target)
        if expected is not None and payload != expected:
            raise ValueError("Archive content differs from the build inputs")
        return prefix, payload


def build(source, output):
    version = version_of(source)
    # Validate all inputs before replacing any existing release archive.
    plans = {platform: package_files(source, platform, version) for platform in PLATFORMS}
    output.mkdir(parents=True, exist_ok=True)
    results = []
    for platform, members in plans.items():
        root = "Rive2AE-Importer-v" + version + "-" + platform
        destination = output / (root + ".zip")
        fd, temporary = tempfile.mkstemp(prefix=".rive2ae-", suffix=".zip", dir=output)
        os.close(fd)
        candidate = Path(temporary)
        try:
            with zipfile.ZipFile(candidate, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as package:
                for name, content in sorted(members.items()):
                    info = zipfile.ZipInfo(root + "/" + name, date_time=(2026, 11, 30, 0, 0, 0))
                    info.create_system = 3
                    mode = 0o755 if name.endswith(".command") else 0o644
                    info.external_attr = (stat.S_IFREG | mode) << 16
                    info.compress_type = zipfile.ZIP_DEFLATED
                    package.writestr(info, content, compresslevel=9)
            verify_archive(candidate, members)
            os.replace(candidate, destination)
            results.append(destination)
        finally:
            candidate.unlink(missing_ok=True)
    checksums = "".join(digest(path.read_bytes()) + "  " + path.name + "\n" for path in results)
    with (output / "SHA256SUMS.txt").open("w", encoding="ascii", newline="\n") as stream:
        stream.write(checksums)
    return results


def test_installer(archive, platform):
    prefix, payload = verify_archive(archive)
    with tempfile.TemporaryDirectory(prefix="rive2ae-install-") as temp:
        root = Path(temp)
        with zipfile.ZipFile(archive) as package:
            package.extractall(root)
        folder = root / prefix.rstrip("/")
        install = root / "User data with spaces 测试" / "extensions" / EXTENSION_ID
        if platform == "macOS":
            command = ["bash", str(folder / "Install-macOS.command"), "--destination", str(install), "--no-prompt"]
        else:
            shell = shutil.which("powershell.exe") or shutil.which("pwsh")
            if shell is None:
                raise RuntimeError("Windows installer tests need PowerShell")
            command = [shell, "-NoLogo", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File",
                       str(folder / "Install-Windows.ps1"), "-Destination", str(install), "-NoPrompt"]
        def run():
            result = subprocess.run(command, capture_output=True)
            if result.returncode:
                message = (result.stdout + result.stderr).decode("utf-8", errors="replace")
                raise RuntimeError("Installer failed on " + platform + ": " + message)
        def matches():
            expected = {name.split("/", 2)[2]: content for name, content in payload.items() if name.startswith("extension/")}
            actual = {path.relative_to(install).as_posix(): path.read_bytes() for path in install.rglob("*") if path.is_file()}
            if actual != expected:
                raise AssertionError("Installed payload differs from the ZIP")
        run()
        matches()
        sentinel = install / "preserved-user-file.txt"
        sentinel.write_text("upgrade backup", encoding="utf-8")
        run()
        matches()
        backups = list((install.parent / "Rive2AE-backups").glob("extension-*"))
        if len(backups) != 1 or (backups[0] / sentinel.name).read_text(encoding="utf-8") != "upgrade backup":
            raise AssertionError("Upgrade did not preserve the prior extension")
        # A damaged download must fail before replacing an existing installation.
        corrupt = folder / "extension" / EXTENSION_ID / "vendor/rive.wasm"
        corrupt.write_bytes(b"damaged package")
        result = subprocess.run(command, capture_output=True)
        if result.returncode == 0:
            raise AssertionError("Corrupted extension payload was accepted")
        matches()
        if len(list((install.parent / "Rive2AE-backups").glob("extension-*"))) != 1:
            raise AssertionError("A failed validation modified upgrade backups")
        print(platform + " extracted installation, payload identity, upgrade backup and corruption rejection passed")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--output", type=Path, default=Path("dist"))
    parser.add_argument("--test-installers", action="store_true")
    args = parser.parse_args()
    packages = build(args.source.resolve(), args.output.resolve())
    for archive in packages:
        print(archive.name + " " + digest(archive.read_bytes()))
    if args.test_installers:
        platform = "Windows" if os.name == "nt" else "macOS"
        if sys.platform != "darwin" and platform == "macOS":
            raise RuntimeError("Run native installer tests on macOS or Windows")
        test_installer(packages[0 if platform == "macOS" else 1], platform)


if __name__ == "__main__":
    main()
