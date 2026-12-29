#!/bin/sh
set -eu
cd "$(dirname "$0")"
if ! command -v npm >/dev/null || ! command -v node >/dev/null || ! node -e 'process.exit(Number(process.versions.node.split(".")[0])<24?1:0)'; then
  case "$(uname -s)" in Darwin) os=darwin;; Linux) os=linux;; *) echo "Sistema sem suporte à instalação automática" >&2; exit 1;; esac
  case "$(uname -m)" in arm64|aarch64) arch=arm64;; x86_64|amd64) arch=x64;; *) echo "Use Node 26 LTS na arquitetura deste computador" >&2; exit 1;; esac
  version=v26.13.0
  folder="node-$version-$os-$arch"
  tools="$PWD/.local/tools"
  if ! test -x "$tools/$folder/bin/node"; then
    mkdir -p "$tools"
    (
      cd "$tools"
      file="$folder.tar.gz"
      url="https://nodejs.org/dist/$version"
      curl -fsSL --max-time 240 -o "$file" "$url/$file"
      curl -fsSL --max-time 45 -o SHASUMS256.txt "$url/SHASUMS256.txt"
      awk -v f="$file" '$2==f{print}' SHASUMS256.txt > node.sha
      test -s node.sha
      if command -v sha256sum >/dev/null; then sha256sum -c node.sha; else shasum -a 256 -c node.sha; fi
      tar xzf "$file"
    )
  fi
  export PATH="$tools/$folder/bin:$PATH"
fi
exec node scripts/setup.mjs "$@"
