#!/usr/bin/env bash
# Installs the Fanplay factory on a fresh Ubuntu 24.04 x86-64 VPS. Run as root:
#
#   curl -fsSL https://raw.githubusercontent.com/Park-Hip/fanplay-studio/main/deploy/vps/setup.sh -o setup.sh
#   sudo bash setup.sh
#
# Safe to run again: every step checks what is already there. What it cannot do for you (signing
# in to Claude, Codex, GitHub and MausBot, creating the bots) is listed at the end and in README.md.
set -euo pipefail

REPO_URL="${REPO_URL:-https://github.com/Park-Hip/fanplay-studio.git}"
FACTORY_USER="${FACTORY_USER:-factory}"
FACTORY_CHIEF_LOGIN="${FACTORY_CHIEF_LOGIN:-parkhip-bot}"
FACTORY_REVIEWER_LOGIN="${FACTORY_REVIEWER_LOGIN:-parkhip-bot-junior}"
# Commits must carry the noreply email of the account that pushes them, so GitHub can attribute
# them; each worktree adds a bot name and Reviewer uses a separate GitHub identity.
BOT_GIT_EMAIL="${BOT_GIT_EMAIL:-364377019+parkhip-bot@users.noreply.github.com}"
REVIEWER_GIT_EMAIL="${REVIEWER_GIT_EMAIL:-364461973+parkhip-bot-junior@users.noreply.github.com}"
FACTORY_HOME="/srv/fanplay"
PREVIEW_DIR="$FACTORY_HOME/previews"
NODE_MAJOR=24
# pnpm comes through corepack; never stop to ask before downloading it.
export COREPACK_ENABLE_DOWNLOAD_PROMPT=0

log() { printf '\n▶ %s\n' "$*"; }

if [[ $EUID -ne 0 ]]; then echo "Run as root (sudo bash setup.sh)." >&2; exit 1; fi
if ! grep -q 'VERSION_ID="24.04"' /etc/os-release; then
  echo "Expected Ubuntu 24.04; continuing anyway." >&2
fi

log "System packages"
apt-get update -y
apt-get install -y ca-certificates curl git gnupg ufw debian-keyring debian-archive-keyring apt-transport-https python3-pil

log "Node.js $NODE_MAJOR and pnpm"
if ! node --version 2>/dev/null | grep -q "^v$NODE_MAJOR\."; then
  curl -fsSL "https://deb.nodesource.com/setup_${NODE_MAJOR}.x" | bash -
  apt-get install -y nodejs
fi
corepack enable

log "GitHub CLI"
if ! command -v gh >/dev/null; then
  curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg \
    -o /usr/share/keyrings/githubcli-archive-keyring.gpg
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" \
    > /etc/apt/sources.list.d/github-cli.list
  apt-get update -y
  apt-get install -y gh
fi

log "Caddy (serves the play-test previews)"
if ! command -v caddy >/dev/null; then
  curl -fsSL 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' \
    | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -fsSL 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' \
    > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -y
  apt-get install -y caddy
fi

log "Factory user $FACTORY_USER"
if ! id "$FACTORY_USER" >/dev/null 2>&1; then
  useradd --create-home --shell /bin/bash "$FACTORY_USER"
fi
mkdir -p "$FACTORY_HOME/worktrees" "$PREVIEW_DIR"
chown -R "$FACTORY_USER:$FACTORY_USER" "$FACTORY_HOME"
# Caddy only reads the previews; the factory user writes them.
chmod 755 "$FACTORY_HOME" "$PREVIEW_DIR"

as_factory() { sudo -u "$FACTORY_USER" -H bash -lc "export COREPACK_ENABLE_DOWNLOAD_PROMPT=0; $*"; }

log "Agent CLIs and OpenMausBot for $FACTORY_USER (Claude Code, Codex, Command Code)"
as_factory '(umask 077; mkdir -p ~/.config/gh ~/.config/gh-reviewer) && mkdir -p ~/.local/bin ~/.npm-global && chmod 700 ~/.config/gh ~/.config/gh-reviewer && npm config set prefix ~/.npm-global'
as_factory 'grep -q "\.npm-global/bin" ~/.profile || echo "export PATH=\$HOME/.npm-global/bin:\$PATH" >> ~/.profile'
as_factory 'grep -q "\.local/bin" ~/.profile || sed -i "1i export PATH=\"\$HOME/.local/bin:\$PATH\"" ~/.profile'
as_factory 'command -v claude >/dev/null || npm install -g @anthropic-ai/claude-code'
as_factory '[[ -d ~/.npm-global/lib/node_modules/@anthropic-ai/claude-agent-sdk ]] || npm install -g @anthropic-ai/claude-agent-sdk'
as_factory 'command -v codex >/dev/null || npm install -g @openai/codex'
as_factory 'command -v command-code >/dev/null || npm install -g command-code'
as_factory 'command -v openmausbot >/dev/null || npm install -g openmausbot'

log "Repository and worktrees"
if [[ ! -d "$FACTORY_HOME/repo/.git" ]]; then
  as_factory "git clone '$REPO_URL' '$FACTORY_HOME/repo'"
fi
as_factory "cd '$FACTORY_HOME/repo' && git fetch origin && pnpm install"
# Chromium for Playwright, with the system libraries it needs (installed as root).
# @playwright/test lives in @fanplay/template-phaser rather than the workspace root.
(cd "$FACTORY_HOME/repo" && pnpm --filter @fanplay/template-phaser exec playwright install-deps chromium)
as_factory "cd '$FACTORY_HOME/repo' && pnpm --filter @fanplay/template-phaser exec playwright install chromium"
for w in chief builder review; do
  if [[ ! -d "$FACTORY_HOME/worktrees/$w" ]]; then
    as_factory "cd '$FACTORY_HOME/repo' && git worktree add --detach '$FACTORY_HOME/worktrees/$w' origin/main"
  fi
  as_factory "cd '$FACTORY_HOME/worktrees/$w' && pnpm install"
done

log "Git commit identity and Reviewer gh isolation"
as_factory "git config --global user.name '$FACTORY_CHIEF_LOGIN' && git config --global user.email '$BOT_GIT_EMAIL'"
as_factory "git -C '$FACTORY_HOME/repo' config extensions.worktreeConfig true"
for pair in chief:Chief builder:Builder review:Reviewer; do
  w="${pair%%:*}"
  email="$BOT_GIT_EMAIL"
  [[ "$w" == "review" ]] && email="$REVIEWER_GIT_EMAIL"
  as_factory "git -C '$FACTORY_HOME/worktrees/$w' config --worktree user.name 'Fanplay ${pair#*:}'"
  as_factory "git -C '$FACTORY_HOME/worktrees/$w' config --worktree user.email '$email'"
done
# Route gh calls from the review worktree to ~/.config/gh-reviewer regardless of bot engine.
FACTORY_HOME_USER="$(eval echo "~$FACTORY_USER")"
cat > "$FACTORY_HOME_USER/.local/bin/gh" <<EOF
#!/usr/bin/env bash
case "\$PWD" in
  $FACTORY_HOME/worktrees/review|$FACTORY_HOME/worktrees/review/*)
    export GH_CONFIG_DIR="\${GH_CONFIG_DIR:-\$HOME/.config/gh-reviewer}"
    ;;
esac
exec /usr/bin/gh "\$@"
EOF
chown "$FACTORY_USER:$FACTORY_USER" "$FACTORY_HOME_USER/.local/bin/gh"
chmod 755 "$FACTORY_HOME_USER/.local/bin/gh"
as_factory "git -C '$FACTORY_HOME/worktrees/review' config --worktree credential.https://github.com.helper ''"
as_factory "git -C '$FACTORY_HOME/worktrees/review' config --worktree --add credential.https://github.com.helper '!$FACTORY_HOME_USER/.local/bin/gh auth git-credential'"

log "Factory and preview environment for every bot"
PUBLIC_IP="${PUBLIC_IP:-$(curl -fsS --connect-timeout 5 --max-time 10 https://api.ipify.org || curl -fsS --connect-timeout 5 --max-time 10 https://ifconfig.me/ip || true)}"
PUBLIC_IP="${PUBLIC_IP//[[:space:]]/}"
if [[ -z "$PUBLIC_IP" || ! "$PUBLIC_IP" =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "ERROR: Could not determine a valid IPv4 PUBLIC_IP (got '${PUBLIC_IP}'). Set PUBLIC_IP=<ipv4> and re-run setup.sh." >&2
  exit 1
fi
PREVIEW_HOST="play.${PUBLIC_IP//./-}.sslip.io"
cat > /etc/profile.d/fanplay.sh <<EOF
export FACTORY_PREVIEW_DIR="$PREVIEW_DIR"
export FACTORY_PREVIEW_URL="https://$PREVIEW_HOST"
export FACTORY_CHIEF_LOGIN="$FACTORY_CHIEF_LOGIN"
export FACTORY_REVIEWER_LOGIN="$FACTORY_REVIEWER_LOGIN"
export FACTORY_CHIEF_MENTION="@Chief"
export FACTORY_BUILDER_MENTION="@Builder"
export FACTORY_REVIEWER_MENTION="@Reviewer"
export FACTORY_CHANNEL="Factory"
export OPENMAUSBOT_URL="http://127.0.0.1:8799"
EOF
chmod 644 /etc/profile.d/fanplay.sh

mkdir -p /etc/fanplay
cat > /etc/fanplay/tick.env <<EOF
OPENMAUSBOT_URL=http://127.0.0.1:8799
FACTORY_CHANNEL=Factory
FACTORY_CHIEF_LOGIN=$FACTORY_CHIEF_LOGIN
FACTORY_REVIEWER_LOGIN=$FACTORY_REVIEWER_LOGIN
FACTORY_CHIEF_MENTION=@Chief
FACTORY_BUILDER_MENTION=@Builder
FACTORY_REVIEWER_MENTION=@Reviewer
EOF
chmod 644 /etc/fanplay/tick.env

log "Caddy site $PREVIEW_HOST (shared via /etc/caddy/sites.d/*.caddy)"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CADDYFILE_SRC="$SCRIPT_DIR/Caddyfile"
[[ -f "$CADDYFILE_SRC" ]] || CADDYFILE_SRC="$FACTORY_HOME/repo/deploy/vps/Caddyfile"
if [[ ! -f /etc/caddy/preview.env ]]; then
  PREVIEW_PASSWORD="$(openssl rand -base64 12)"
  PREVIEW_HASH="$(caddy hash-password --plaintext "$PREVIEW_PASSWORD")"
  (
    umask 077
    cat > /etc/caddy/preview.env <<EOF
PREVIEW_HOST=$PREVIEW_HOST
PREVIEW_DIR=$PREVIEW_DIR
PREVIEW_USER=fanplay
PREVIEW_HASH=$PREVIEW_HASH
EOF
    printf '%s\n' "$PREVIEW_PASSWORD" > /root/preview-password.txt
  )
else
  chmod 600 /etc/caddy/preview.env
  [[ -f /root/preview-password.txt ]] && chmod 600 /root/preview-password.txt
fi
mkdir -p /etc/caddy/sites.d
cp "$CADDYFILE_SRC" /etc/caddy/sites.d/fanplay-preview.caddy
if [[ ! -f /etc/caddy/Caddyfile ]]; then
  printf 'import /etc/caddy/sites.d/*.caddy\n' > /etc/caddy/Caddyfile
elif ! grep -qF 'import /etc/caddy/sites.d/*.caddy' /etc/caddy/Caddyfile; then
  printf '\nimport /etc/caddy/sites.d/*.caddy\n' >> /etc/caddy/Caddyfile
fi
chmod 644 /etc/caddy/sites.d/fanplay-preview.caddy /etc/caddy/Caddyfile
mkdir -p /etc/systemd/system/caddy.service.d
cat > /etc/systemd/system/caddy.service.d/fanplay.conf <<'EOF'
[Service]
EnvironmentFile=/etc/caddy/preview.env
EOF
chmod 644 /etc/systemd/system/caddy.service.d/fanplay.conf
systemctl daemon-reload
systemctl restart caddy

log "Deterministic coordinator systemd units (fanplay-tick.timer, 60s)"
for unit in fanplay-tick.service fanplay-tick.timer fanplay-tick@.service fanplay-tick@.timer; do
  unit_src="$SCRIPT_DIR/$unit"
  [[ -f "$unit_src" ]] || unit_src="$FACTORY_HOME/repo/deploy/vps/$unit"
  cp "$unit_src" "/etc/systemd/system/$unit"
  chmod 644 "/etc/systemd/system/$unit"
done
systemctl daemon-reload

log "Firewall: SSH and HTTPS only (MausBot uses an outbound tunnel)"
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

cat <<EOF

Done. Previews: https://$PREVIEW_HOST/<slug>/  (user fanplay, password in /root/preview-password.txt)
Note: also open TCP 80 and 443 in your cloud provider firewall (e.g. AWS Lightsail Networking).

Next, as $FACTORY_USER (sudo -iu $FACTORY_USER), follow deploy/vps/README.md:
  1. claude                                                  # sign in to Claude Code
  2. codex login --device-auth                               # sign in to Codex
  3. cmd login && cmd config set --scope user image-vision enabled  # optional: Command Code (DeepSeek)
  4. gh auth login && gh auth setup-git                      # as $FACTORY_CHIEF_LOGIN
  5. GH_CONFIG_DIR=~/.config/gh-reviewer gh auth login       # as $FACTORY_REVIEWER_LOGIN
  6. openmausbot account login && install mausbot.service    # see deploy/vps/README.md
  7. openmausbot set-model Builder --model commandCode/deepseek/deepseek-v4.1-flash
     && lock toolScope.deny (close_thread, coordinate_bots)
     && sudo systemctl enable --now fanplay-tick.timer       # see deploy/vps/README.md
EOF
