#!/bin/zsh
cd "$(dirname "$0")/sales"
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
if curl -sf http://127.0.0.1:58420/status >/dev/null; then
 open http://127.0.0.1:58420/
 exit
fi
if [[ -z "$DEEPSEEK_API_KEY" ]]; then
 read -rs "DEEPSEEK_API_KEY?输入 DeepSeek API Key（隐藏输入，回车跳过使用本地模式） "
 echo
 export DEEPSEEK_API_KEY
fi
(sleep 1; open http://127.0.0.1:58420/) &
node server.mjs
