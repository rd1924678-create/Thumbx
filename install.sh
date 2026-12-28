#!/usr/bin/env bash
set -e

REPO_URL="https://github.com/rd1924678-create/Thumbx.git"
TARGET_DIR="$HOME/Desktop/Thumbx"

echo "============================================"
echo "  ThumbX End-to-End Installer"
echo "============================================"

OS="$(uname -s)"

if [ "$OS" = "Darwin" ]; then
  if ! command -v brew >/dev/null 2>&1; then
    echo "[INSTALLING] Homebrew..."
    /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
    eval "$(/opt/homebrew/bin/brew shellenv 2>/dev/null || /usr/local/bin/brew shellenv 2>/dev/null || true)"
  fi
  command -v git >/dev/null 2>&1 || brew install git
  command -v python3 >/dev/null 2>&1 || brew install python
  command -v npm >/dev/null 2>&1 || brew install node
elif [ "$OS" = "Linux" ]; then
  if command -v apt-get >/dev/null 2>&1; then
    NEED_UPDATE=0
    for cmd in git python3 npm; do
      command -v "$cmd" >/dev/null 2>&1 || NEED_UPDATE=1
    done
    if [ "$NEED_UPDATE" -eq 1 ]; then
      sudo apt-get update
      command -v git >/dev/null 2>&1 || sudo apt-get install -y git
      command -v python3 >/dev/null 2>&1 || sudo apt-get install -y python3 python3-pip
      command -v npm >/dev/null 2>&1 || sudo apt-get install -y nodejs npm
    fi
  fi
fi

if [ -d "$TARGET_DIR" ]; then
  echo "Updating existing ThumbX at $TARGET_DIR..."
  cd "$TARGET_DIR"
  git pull
else
  echo "Cloning ThumbX into $TARGET_DIR..."
  git clone "$REPO_URL" "$TARGET_DIR"
  cd "$TARGET_DIR"
fi

chmod +x start.sh
./start.sh
