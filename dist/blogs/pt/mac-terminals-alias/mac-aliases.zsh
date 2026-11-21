# ------------------------------------------------------------
# Aliases para o terminal do Mac, de tonyschaffert.com
# https://tonyschaffert.com/blogs/pt/mac-terminals-alias/
# Cole no ~/.zshrc e depois rode: source ~/.zshrc
# ------------------------------------------------------------

# Navegação
# Sobe uma pasta.
alias ..='cd ..'
# Sobe duas pastas.
alias ...='cd ../..'
# Sobe três pastas.
alias ....='cd ../../..'
# Vai para a sua pasta pessoal.
alias home='cd ~'
# Vai para Downloads.
alias dl='cd ~/Downloads'
# Vai para a Mesa.
alias dt='cd ~/Desktop'
# Vai para Documentos.
alias docs='cd ~/Documents'

# Arquivos e pastas
# Lista tudo, com tamanhos legíveis.
alias ll='ls -lahG'
# Lista curta, incluindo arquivos ocultos.
alias la='ls -AG'
# Lista tudo, do mais recente ao mais antigo.
alias lt='ls -lahGt'
# Copia, mas pergunta antes de sobrescrever.
alias cp='cp -iv'
# Move, mas pergunta antes de sobrescrever.
alias mv='mv -iv'
# Cria pastas aninhadas de uma vez.
alias mkdir='mkdir -pv'
# Apaga todos os arquivos .DS_Store dentro da pasta atual.
alias dsclean="find . -type f -name '.DS_Store' -delete"

# Atalhos do shell
# Limpa a tela.
alias c='clear'
# Mostra o histórico de comandos.
alias h='history'
# Aplica as mudanças da configuração sem reabrir o terminal.
alias reload='source ~/.zshrc'
# Abre a sua configuração no TextEdit.
alias zshrc='open -e ~/.zshrc'
# Mostra o seu PATH, uma entrada por linha.
alias path='echo $PATH | tr ":" "\n"'

# Só no Mac
# Abre a pasta atual no Finder.
alias o='open .'
# Copia o caminho da pasta atual para a área de transferência.
alias cpwd='pwd | tr -d "\n" | pbcopy'
# Mostra os arquivos ocultos no Finder.
alias showfiles='defaults write com.apple.finder AppleShowAllFiles -bool true && killall Finder'
# Oculta os arquivos de novo.
alias hidefiles='defaults write com.apple.finder AppleShowAllFiles -bool false && killall Finder'
# Apaga a tela na hora.
alias afk='pmset displaysleepnow'
# Mantém o Mac acordado até você apertar Control C.
alias awake='caffeinate -d'
# Nível da bateria e tempo restante.
alias battery='pmset -g batt'

# Rede
# O seu endereço IP público.
alias myip='curl -s https://api.ipify.org && echo'
# O seu IP na rede local (Wi-Fi na maioria dos Macs).
alias localip='ipconfig getifaddr en0'
# Mostra quais apps estão ouvindo em quais portas.
alias ports='lsof -iTCP -sTCP:LISTEN -n -P'
# Limpa o cache de DNS. Pede a sua senha.
alias flushdns='sudo dscacheutil -flushcache && sudo killall -HUP mDNSResponder'
# Teste de velocidade da internet que já vem no macOS 12 ou mais recente.
alias speedtest='networkQuality'

# Git
# Status curto, com o nome da branch.
alias gs='git status -sb'
# Adiciona um arquivo ao stage.
alias ga='git add'
# Adiciona tudo ao stage.
alias gaa='git add -A'
# Faz o commit com mensagem: gc "corrige erro".
alias gc='git commit -m'
# Envia para o remoto.
alias gp='git push'
# Puxa do remoto.
alias gl='git pull'
# Troca de branch.
alias gco='git checkout'
# Lista as branches.
alias gb='git branch'
# Mostra o que mudou.
alias gd='git diff'
# Os últimos 15 commits em um gráfico compacto.
alias glog='git log --oneline --graph --decorate -15'
# Desfaz o último commit e mantém as suas alterações.
alias undo='git reset --soft HEAD~1'

# Ferramentas extras
# Estes precisam do Homebrew. O segundo também precisa do fzf: brew install fzf.
# Atualiza o Homebrew e tudo o que foi instalado com ele.
alias brewup='brew update && brew upgrade && brew cleanup'
# Escolhe uma branch recente em uma lista com busca e troca para ela.
alias cbr='git branch --sort=-committerdate --format="%(refname:short)" | fzf --header "Checkout recent branch" --preview "git diff {1}" | xargs git checkout'
