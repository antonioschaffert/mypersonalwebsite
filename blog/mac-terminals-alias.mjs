// Post: Mac terminal aliases. Text is per language; the alias commands are shared.
// Edit this file, then run: node scripts/build-blog.mjs

export default {
  slug: 'mac-terminals-alias',
  type: 'aliases',
  date: '2026-11-21',
  file: 'mac-aliases.zsh',
  demo: 'glog',
  text: {
    en: {
      title: 'Mac terminal aliases',
      headline: ['Type less.', 'Do ', 'more.'],
      description: 'Mac terminal aliases you can copy and paste into zsh: navigation, git, network and macOS shortcuts. Copy one, copy a group, or download the whole file.',
      lead: count => `${count} aliases to make your Mac terminal faster. Copy one, copy a group, or grab the whole file. Setup takes about a minute.`,
      tags: ['TERMINAL', 'MAC', 'ZSH'],
      card: 'Shortcuts for navigation, git, network and macOS, ready to copy and paste.',
    },
    pt: {
      title: 'Aliases para o terminal do Mac',
      headline: ['Digite menos.', 'Faça ', 'mais.'],
      description: 'Aliases para o terminal do Mac, prontos para copiar e colar no zsh: navegação, git, rede e atalhos do macOS. Copie um, copie um grupo ou baixe o arquivo completo.',
      lead: count => `${count} aliases para deixar o terminal do seu Mac mais rápido. Copie um, copie um grupo ou baixe o arquivo completo. A instalação leva cerca de um minuto.`,
      tags: ['TERMINAL', 'MAC', 'ZSH'],
      card: 'Atalhos de navegação, git, rede e macOS, prontos para copiar e colar.',
    },
  },
  groups: [
    {
      id: 'navigation',
      title: { en: 'Get around', pt: 'Navegação' },
      items: [
        ["alias ..='cd ..'", { en: 'Up one folder.', pt: 'Sobe uma pasta.' }],
        ["alias ...='cd ../..'", { en: 'Up two folders.', pt: 'Sobe duas pastas.' }],
        ["alias ....='cd ../../..'", { en: 'Up three folders.', pt: 'Sobe três pastas.' }],
        ["alias home='cd ~'", { en: 'Jump to your home folder.', pt: 'Vai para a sua pasta pessoal.' }],
        ["alias dl='cd ~/Downloads'", { en: 'Jump to Downloads.', pt: 'Vai para Downloads.' }],
        ["alias dt='cd ~/Desktop'", { en: 'Jump to the Desktop.', pt: 'Vai para a Mesa.' }],
        ["alias docs='cd ~/Documents'", { en: 'Jump to Documents.', pt: 'Vai para Documentos.' }],
      ],
    },
    {
      id: 'files',
      title: { en: 'Files and folders', pt: 'Arquivos e pastas' },
      items: [
        ["alias ll='ls -lahG'", { en: 'List everything, with sizes you can read.', pt: 'Lista tudo, com tamanhos legíveis.' }],
        ["alias la='ls -AG'", { en: 'Short list that includes hidden files.', pt: 'Lista curta, incluindo arquivos ocultos.' }],
        ["alias lt='ls -lahGt'", { en: 'List everything, newest first.', pt: 'Lista tudo, do mais recente ao mais antigo.' }],
        ["alias cp='cp -iv'", { en: 'Copy, but ask before overwriting.', pt: 'Copia, mas pergunta antes de sobrescrever.' }],
        ["alias mv='mv -iv'", { en: 'Move, but ask before overwriting.', pt: 'Move, mas pergunta antes de sobrescrever.' }],
        ["alias mkdir='mkdir -pv'", { en: 'Create nested folders in one go.', pt: 'Cria pastas aninhadas de uma vez.' }],
        ["alias dsclean=\"find . -type f -name '.DS_Store' -delete\"", { en: 'Delete every .DS_Store file under the current folder.', pt: 'Apaga todos os arquivos .DS_Store dentro da pasta atual.' }],
      ],
    },
    {
      id: 'shell',
      title: { en: 'Shell shortcuts', pt: 'Atalhos do shell' },
      items: [
        ["alias c='clear'", { en: 'Clear the screen.', pt: 'Limpa a tela.' }],
        ["alias h='history'", { en: 'Show your command history.', pt: 'Mostra o histórico de comandos.' }],
        ["alias reload='source ~/.zshrc'", { en: 'Apply changes to your config without reopening the terminal.', pt: 'Aplica as mudanças da configuração sem reabrir o terminal.' }],
        ["alias zshrc='open -e ~/.zshrc'", { en: 'Open your config in TextEdit.', pt: 'Abre a sua configuração no TextEdit.' }],
        ["alias path='echo $PATH | tr \":\" \"\\n\"'", { en: 'Print your PATH, one entry per line.', pt: 'Mostra o seu PATH, uma entrada por linha.' }],
      ],
    },
    {
      id: 'mac',
      title: { en: 'Only on a Mac', pt: 'Só no Mac' },
      items: [
        ["alias o='open .'", { en: 'Open the current folder in Finder.', pt: 'Abre a pasta atual no Finder.' }],
        ["alias cpwd='pwd | tr -d \"\\n\" | pbcopy'", { en: 'Copy the current folder path to the clipboard.', pt: 'Copia o caminho da pasta atual para a área de transferência.' }],
        ["alias showfiles='defaults write com.apple.finder AppleShowAllFiles -bool true && killall Finder'", { en: 'Show hidden files in Finder.', pt: 'Mostra os arquivos ocultos no Finder.' }],
        ["alias hidefiles='defaults write com.apple.finder AppleShowAllFiles -bool false && killall Finder'", { en: 'Hide them again.', pt: 'Oculta os arquivos de novo.' }],
        ["alias afk='pmset displaysleepnow'", { en: 'Put the display to sleep right now.', pt: 'Apaga a tela na hora.' }],
        ["alias awake='caffeinate -d'", { en: 'Keep the Mac awake until you press Control C.', pt: 'Mantém o Mac acordado até você apertar Control C.' }],
        ["alias battery='pmset -g batt'", { en: 'Battery level and time remaining.', pt: 'Nível da bateria e tempo restante.' }],
      ],
    },
    {
      id: 'network',
      title: { en: 'Network', pt: 'Rede' },
      items: [
        ["alias myip='curl -s https://api.ipify.org && echo'", { en: 'Your public IP address.', pt: 'O seu endereço IP público.' }],
        ["alias localip='ipconfig getifaddr en0'", { en: 'Your IP on the local network (Wi-Fi on most Macs).', pt: 'O seu IP na rede local (Wi-Fi na maioria dos Macs).' }],
        ["alias ports='lsof -iTCP -sTCP:LISTEN -n -P'", { en: 'See which apps are listening on which ports.', pt: 'Mostra quais apps estão ouvindo em quais portas.' }],
        ["alias flushdns='sudo dscacheutil -flushcache && sudo killall -HUP mDNSResponder'", { en: 'Clear the DNS cache. Asks for your password.', pt: 'Limpa o cache de DNS. Pede a sua senha.' }],
        ["alias speedtest='networkQuality'", { en: 'Internet speed test built into macOS 12 and later.', pt: 'Teste de velocidade da internet que já vem no macOS 12 ou mais recente.' }],
      ],
    },
    {
      id: 'git',
      title: { en: 'Git', pt: 'Git' },
      items: [
        ["alias gs='git status -sb'", { en: 'Short status with the branch name.', pt: 'Status curto, com o nome da branch.' }],
        ["alias ga='git add'", { en: 'Stage a file.', pt: 'Adiciona um arquivo ao stage.' }],
        ["alias gaa='git add -A'", { en: 'Stage everything.', pt: 'Adiciona tudo ao stage.' }],
        ["alias gc='git commit -m'", { en: 'Commit with a message: gc "fix typo".', pt: 'Faz o commit com mensagem: gc "corrige erro".' }],
        ["alias gp='git push'", { en: 'Push.', pt: 'Envia para o remoto.' }],
        ["alias gl='git pull'", { en: 'Pull.', pt: 'Puxa do remoto.' }],
        ["alias gco='git checkout'", { en: 'Switch branch.', pt: 'Troca de branch.' }],
        ["alias gb='git branch'", { en: 'List branches.', pt: 'Lista as branches.' }],
        ["alias gd='git diff'", { en: 'See what changed.', pt: 'Mostra o que mudou.' }],
        ["alias glog='git log --oneline --graph --decorate -15'", { en: 'The last 15 commits as a compact graph.', pt: 'Os últimos 15 commits em um gráfico compacto.' }],
        ["alias undo='git reset --soft HEAD~1'", { en: 'Undo the last commit and keep your changes.', pt: 'Desfaz o último commit e mantém as suas alterações.' }],
      ],
    },
    {
      id: 'extras',
      title: { en: 'Power tools', pt: 'Ferramentas extras' },
      note: {
        en: 'These need Homebrew. The second one also needs fzf: brew install fzf.',
        pt: 'Estes precisam do Homebrew. O segundo também precisa do fzf: brew install fzf.',
      },
      items: [
        ["alias brewup='brew update && brew upgrade && brew cleanup'", { en: 'Update Homebrew and everything installed with it.', pt: 'Atualiza o Homebrew e tudo o que foi instalado com ele.' }],
        ["alias cbr='git branch --sort=-committerdate --format=\"%(refname:short)\" | fzf --header \"Checkout recent branch\" --preview \"git diff {1}\" | xargs git checkout'", { en: 'Pick a recent branch from a searchable list and switch to it.', pt: 'Escolhe uma branch recente em uma lista com busca e troca para ela.' }],
      ],
    },
  ],
};
