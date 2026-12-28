#!/usr/bin/env bash
set -e

REPO_URL="https://github.com/rd1924678-create/Thumbx.git"
TARGET_DIR="$HOME/Desktop/Thumbx"

echo "Installing ThumbX into $TARGET_DIR..."
command -v git >/dev/null 2>&1 || { echo "[ERROR] git is required."; exit 1; }

if [ -d "$TARGET_DIR" ]; then
  cd "$TARGET_DIR"
  git pull
else
  git clone "$REPO_URL" "$TARGET_DIR"
  cd "$TARGET_DIR"
fi

chmod +x start.sh
./start.sh
