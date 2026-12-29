#!/bin/sh
# BloodyChef (bchef) installer for Linux x86_64 and macOS arm64.
# Usage:
#   curl -fsSL https://xsavikx.github.io/bloodychef/install.sh | sh
# Options (env vars):
#   BCHEF_VERSION      Release tag to install (default: latest)
#   BCHEF_INSTALL_DIR  Target directory (default: $HOME/.local/bin)
#   BCHEF_ONLY_MAIN    Set to 1 to install only bchef (skip standalone tools)
set -eu

REPO="xSAVIKx/bloodychef"
VERSION="${BCHEF_VERSION:-latest}"
INSTALL_DIR="${BCHEF_INSTALL_DIR:-$HOME/.local/bin}"
ONLY_MAIN="${BCHEF_ONLY_MAIN:-0}"

need_cmd() {
  command -v "$1" >/dev/null 2>&1 || {
    echo "Error: required command '$1' not found." >&2
    exit 1
  }
}

need_cmd tar
if command -v curl >/dev/null 2>&1; then
  DOWNLOAD="curl -fsSL"
elif command -v wget >/dev/null 2>&1; then
  DOWNLOAD="wget -qO-"
else
  echo "Error: curl or wget is required." >&2
  exit 1
fi

OS="$(uname -s)"
ARCH="$(uname -m)"

case "${OS}:${ARCH}" in
  Linux:x86_64|Linux:amd64)
    ARCHIVE="bloodychef-linux-x86_64.tar.gz"
    ;;
  Darwin:arm64|Darwin:aarch64)
    ARCHIVE="bloodychef-macos-arm64.tar.gz"
    ;;
  *)
    echo "Unsupported platform: ${OS} ${ARCH}" >&2
    echo "Prebuilt binaries currently cover Linux x86_64, macOS arm64, and Windows x86_64." >&2
    echo "Build from source: https://xsavikx.github.io/bloodychef/docs/#quickstart" >&2
    exit 1
    ;;
esac

if [ "$VERSION" = "latest" ]; then
  BASE_URL="https://github.com/${REPO}/releases/latest/download"
else
  BASE_URL="https://github.com/${REPO}/releases/download/${VERSION}"
fi

TMPDIR_WORK="$(mktemp -d)"
trap 'rm -rf "$TMPDIR_WORK"' EXIT HUP INT TERM

echo "Downloading ${ARCHIVE} (${VERSION})..."
$DOWNLOAD "${BASE_URL}/${ARCHIVE}" > "${TMPDIR_WORK}/${ARCHIVE}"
$DOWNLOAD "${BASE_URL}/SHA256SUMS.txt" > "${TMPDIR_WORK}/SHA256SUMS.txt"

EXPECTED="$(grep "  ${ARCHIVE}\$" "${TMPDIR_WORK}/SHA256SUMS.txt" | awk '{print $1}' | head -n 1 || true)"
if [ -z "$EXPECTED" ]; then
  EXPECTED="$(grep "${ARCHIVE}" "${TMPDIR_WORK}/SHA256SUMS.txt" | awk '{print $1}' | head -n 1 || true)"
fi
if [ -z "$EXPECTED" ]; then
  echo "Error: checksum for ${ARCHIVE} not found in SHA256SUMS.txt." >&2
  exit 1
fi

if command -v sha256sum >/dev/null 2>&1; then
  ACTUAL="$(sha256sum "${TMPDIR_WORK}/${ARCHIVE}" | awk '{print $1}')"
elif command -v shasum >/dev/null 2>&1; then
  ACTUAL="$(shasum -a 256 "${TMPDIR_WORK}/${ARCHIVE}" | awk '{print $1}')"
else
  echo "Error: sha256sum or shasum is required for checksum verification." >&2
  exit 1
fi

if [ "$ACTUAL" != "$EXPECTED" ]; then
  echo "Error: SHA-256 verification failed for ${ARCHIVE}." >&2
  echo "  expected: ${EXPECTED}" >&2
  echo "  actual:   ${ACTUAL}" >&2
  exit 1
fi
echo "SHA-256 verified."

mkdir -p "$INSTALL_DIR"
tar -xzf "${TMPDIR_WORK}/${ARCHIVE}" -C "${TMPDIR_WORK}"

if [ "$ONLY_MAIN" = "1" ]; then
  TOOLS="bchef"
else
  TOOLS="bchef bchef-b64 bchef-hash bchef-gz bchef-json"
fi

for tool in $TOOLS; do
  if [ -f "${TMPDIR_WORK}/${tool}" ]; then
    install_target="${INSTALL_DIR}/${tool}"
    cp "${TMPDIR_WORK}/${tool}" "$install_target"
    chmod 755 "$install_target"
  fi
done

echo "Installed BloodyChef to ${INSTALL_DIR}:"
for tool in $TOOLS; do
  if [ -f "${INSTALL_DIR}/${tool}" ]; then
    echo "  - ${INSTALL_DIR}/${tool}"
  fi
done

case ":${PATH}:" in
  *":${INSTALL_DIR}:"*)
    echo ""
    echo "Try it:"
    echo "  echo -n 'Hello, BloodyChef!' | bchef to-base64"
    ;;
  *)
    echo ""
    echo "Note: ${INSTALL_DIR} is not on your PATH."
    echo "Add it to your shell profile:"
    echo "  export PATH=\"${INSTALL_DIR}:\$PATH\""
    ;;
esac
