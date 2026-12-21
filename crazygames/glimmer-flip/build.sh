#!/usr/bin/env bash
# Builds crazygames/glimmer-flip/glimmer-flip-crazygames.zip from this repo. Run from anywhere.
set -euo pipefail
cd "$(dirname "$0")/../.."
cp crazygames/shared/cg-bridge.js src/crazygames/public/cg-bridge.js
npm run build:crazygames
python crazygames/tools/pack.py dist-crazygames crazygames/glimmer-flip/glimmer-flip-crazygames.zip crazygames
