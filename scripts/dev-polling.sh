#!/usr/bin/env bash
# ==============================================================================
# Bookify - Standalone Opt-In Development Server with Polling
# ==============================================================================
# Usage:
#   ./scripts/dev-polling.sh              # Starts full dev environment with polling
#   ./scripts/dev-polling.sh npm run dev:web  # Starts web frontend only with polling
#   ./scripts/dev-polling.sh <any command>
#
# PURPOSE:
#   Enables Watchpack & Chokidar polling for environments where native OS
#   file-system events (Linux inotify) do NOT reliably propagate:
#     - Docker container bind-mounts
#     - WSL2 accessing Windows NTFS drives (/mnt/c/...)
#     - Virtualized, networked, or NFS/SMB shares
#
#   On native Linux (ext4, btrfs, xfs) or native macOS/Windows filesystems,
#   standard `npm run dev` uses native OS kernel watchers (inotify/fsevents)
#   with near-zero idle CPU and instant Fast Refresh.
# ==============================================================================

set -euo pipefail

# Ensure we run from the project root
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "${ROOT_DIR}"

echo "============================================================"
echo "⚠️  OPT-IN FILE POLLING ENABLED"
echo "============================================================"
echo "ℹ️  Active Environment Variables:"
echo "    WATCHPACK_POLLING=true"
echo "    CHOKIDAR_USEPOLLING=true"
echo ""
echo "💡 Use this mode ONLY inside Docker or WSL cross-drive mounts."
echo "   On native Linux, run 'npm run dev' instead for native inotify."
echo "============================================================"

export WATCHPACK_POLLING=true
export CHOKIDAR_USEPOLLING=true

if [ "$#" -eq 0 ]; then
  exec npm run dev
else
  exec "$@"
fi
