#!/bin/sh
# Xcode Cloud runs this right after it downloads the code, before it builds.
# It installs Node 24 and prepares the Capacitor iPhone project, the same steps
# Codemagic runs (see codemagic.yaml). The app itself loads the live dashboard.
set -eu

# Capacitor's tools need Node 24 or newer; Xcode Cloud's Macs come with Homebrew.
brew install node@24
export PATH="$(brew --prefix node@24)/bin:$PATH"
node --version

cd "$CI_PRIMARY_REPOSITORY_PATH/mobile"
npm ci --ignore-scripts
CAP_TELEMETRY_DISABLED=1 npx cap sync ios
