#!/bin/bash
set -euo pipefail
package_dir="$(cd "$(dirname "$0")" && pwd)"
source_dir="$package_dir/extension/com.moonshot.rive-ae-importer"
destination="$HOME/Library/Application Support/Adobe/CEP/extensions/com.moonshot.rive-ae-importer"
backup_root="$HOME/Library/Application Support/Rive2AE Importer/backups"
enable_debug=0
no_prompt=0
csxs_version=12
custom_destination=0
while [ "$#" -gt 0 ]; do
    case "$1" in
        --destination) destination="$2"; custom_destination=1; shift 2 ;;
        --enable-debug) enable_debug=1; shift ;;
        --no-prompt) no_prompt=1; shift ;;
        --csxs-version) csxs_version="$2"; shift 2 ;;
        *) echo "Unknown option: $1" >&2; exit 2 ;;
    esac
done
if [ "$(basename "$destination")" != "com.moonshot.rive-ae-importer" ]; then
    echo "Destination must end with com.moonshot.rive-ae-importer." >&2
    exit 2
fi
case "$csxs_version" in 11|12) ;; *) echo "CSXS version must be 11 or 12." >&2; exit 2 ;; esac
if [ ! -f "$source_dir/CSXS/manifest.xml" ] || [ ! -f "$source_dir/vendor/rive.wasm" ]; then
    echo "Extract the complete ZIP before running this installer." >&2
    exit 1
fi
if ! (cd "$package_dir" && shasum -a 256 -c PAYLOAD-SHA256SUMS >/dev/null); then
    echo "Extension checksum verification failed. Download and extract the package again." >&2
    exit 1
fi
if [ "$custom_destination" -eq 1 ]; then
    backup_root="$(dirname "$destination")/Rive2AE-backups"
fi
if [ "$no_prompt" -eq 0 ] && [ "$enable_debug" -eq 0 ]; then
    echo "This release is an unsigned Adobe CEP extension."
    echo "Enable unsigned CEP extensions for your user (CSXS $csxs_version)?"
    echo "This preference also permits other unsigned CEP extensions. [y/N]"
    read -r answer
    case "$answer" in y|Y|yes|YES) enable_debug=1 ;; esac
fi
mkdir -p "$(dirname "$destination")"
stage="$(mktemp -d "$(dirname "$destination")/.rive2ae-stage.XXXXXX")"
backup=""
cleanup() {
    if [ -d "$stage" ]; then rm -rf "$stage"; fi
}
trap cleanup EXIT
cp -R "$source_dir/." "$stage/"
if [ -e "$destination" ]; then
    mkdir -p "$backup_root"
    backup="$(mktemp -d "$backup_root/extension-$(date +%Y%m%d-%H%M%S).XXXXXX")"
    rmdir "$backup"
    mv "$destination" "$backup"
fi
if ! mv "$stage" "$destination"; then
    if [ -n "$backup" ]; then mv "$backup" "$destination"; fi
    echo "Installation failed. The previous extension was restored." >&2
    exit 1
fi
if [ "$enable_debug" -eq 1 ]; then
    mkdir -p "$backup_root"
    preference="com.adobe.CSXS.$csxs_version"
    preference_backup="$backup_root/$preference-$(date +%Y%m%d-%H%M%S)-$$.plist"
    if defaults export "$preference" "$preference_backup" >/dev/null 2>&1; then
        echo "CEP preference backup: $preference_backup"
    fi
    defaults write "$preference" PlayerDebugMode -string 1
fi
echo "Installed Rive2AE Importer to $destination"
if [ -n "$backup" ]; then echo "Previous extension backup: $backup"; fi
if [ "$enable_debug" -eq 0 ]; then
    echo "Unsigned CEP loading is unchanged. See INSTALL.en.md or INSTALL.zh-CN.md to enable it."
fi
echo "Restart After Effects, then open Window > Extensions > Rive Importer."
if [ "$no_prompt" -eq 0 ]; then
    echo "Press Return to close."
    read -r answer
fi
