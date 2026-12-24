# Automação Segura com Scripts de Shell

## Visão geral

**Competência:** `shell-script-automation` · **Nível:** Fundamentos · **Revisão da avaliação:** 1

Você vai automatizar uma tarefa pequena e repetitiva com arquivos para uma equipe fictícia. Para isso, vai escrever um script de shell POSIX que confere a própria entrada antes de alterar qualquer coisa, se recusa a substituir trabalho que já existe, informa falhas por meio do seu status de saída e pode ser executado de novo sem causar estrago. Depois, você vai revisar o rascunho de script de um colega, encontrar os defeitos dele a partir de evidências e escrever uma versão mais segura.

Siga **Aprender → Praticar → Construir → Validar**: leia os conceitos, percorra o laboratório guiado, resolva um desafio diferente, de arquivamento, e depois compare suas evidências com cada critério de conclusão. O objetivo é prever, explicar e verificar o que um script faz, não decorar sintaxe.

**Situação da verificação:** a documentação e as fontes POSIX.1-2024 indicadas foram revisadas em 2026-12-07. Em **Linux**, em um único ambiente de referência descartável e documentado (Ubuntu 24.04, `dash` 0.5.12 como `/bin/sh`, Bash 5.2 em modo POSIX para comparação, utilitários GNU, uma única arquitetura de processador), o laboratório guiado foi executado na ordem documentada, o desafio foi resolvido com uma solução de referência, e não por uma pessoa que estivesse aprendendo, e as sondagens planejadas de falha, de comparação entre shells e de limpeza foram executadas em 2026-12-08. Os comandos foram enviados por um script, não digitados por uma pessoa, e os scripts que você escreve em um editor foram criados byte a byte, a partir das listagens, por um processo separado, não por um editor interativo. Todas as verificações passaram. Essas execuções usaram uma revisão anterior deste módulo. Cada bloco de comandos da revisão atual é idêntico, byte a byte, ao daquela, e na mesma ordem; as mudanças posteriores são apenas de redação, feitas depois das execuções e depois de uma revisão independente, e a revisão atual como um todo não foi executada novamente do início ao fim. Um acréscimo foi verificado à parte em 2026-12-09, no mesmo tipo de ambiente e novamente por um script: as instruções para [retomar um desafio interrompido](#retomar-um-desafio-interrompido). A execução direta (`./name.sh`) foi verificada em uma variante do ambiente que permite execução no diretório pessoal; na configuração de referência padrão, o diretório pessoal proíbe execução, e nela foi seguido e verificado o caminho `sh ./...` do módulo. Em **macOS**, em **2026-12-21**, um script executou, em um único Mac, o laboratório guiado, o desafio com a mesma solução de referência e verificações de falha e de limpeza, novamente com os scripts criados a partir das listagens por um processo separado; todas as verificações passaram e, como resultado, o passo 4 ganhou uma frase sobre como `od -c` mostra aspas tipográficas no macOS. **Não validados:** WSL, outros ambientes Linux, outras versões do macOS, um diretório pessoal real no macOS, editores reais e seus arquivos de backup, as perguntas de conhecimento e a autoavaliação, e a solução própria ou a compreensão de quem aprende. O [relatório de validação em Linux](../../../validation/shell-script-automation-linux-l1-closure.md) e o [relatório de validação em macOS](../../../validation/shell-script-automation-macos-validation.md) (ambos em inglês) registram as evidências e suas limitações. As saídas abaixo são resultados esperados, não transcrições registradas. Onde se sabe que os shells diferem, o módulo avisa. Se o seu sistema for diferente, investigue antes de supor um erro. A tradução em português não teve uma validação de execução própria; essas evidências se referem ao módulo em inglês.

## Por que isso importa

As equipes automatizam tarefas pequenas porque repeti-las à mão causa erros: uma pasta criada com o nome errado, uma anotação revisada substituída por um rascunho mais antigo. Um script repete os mesmos passos todas as vezes, inclusive os erros que contém. Um script que não confere a própria entrada, ou que ignora um passo que falhou, pode estragar trabalho mais depressa do que uma pessoa digitando comandos.

Um script confiável tem um contrato claro. Ele declara qual entrada aceita, confere essa entrada antes de alterar qualquer coisa, verifica cada passo que altera algo e informa o resultado com honestidade por meio do seu status de saída. Outros scripts e ferramentas leem esse status para decidir o que fazer em seguida; por isso, um script que diz “sucesso” depois de uma falha engana tudo o que é executado depois dele.

Este módulo estende à automação o hábito de [Operações Seguras com Arquivos no Terminal](terminal-file-operations.md), **localizar, prever, executar, verificar**: **declare o contrato, valide antes de alterar qualquer coisa, verifique cada passo, informe o resultado com honestidade e teste os caminhos de falha tanto quanto o caminho de sucesso.** Os scripts daqui são pequenos de propósito. A automação de produção exige outras habilidades, como laços, funções, registro em log e processos de revisão, que módulos posteriores abordam.

## Pré-requisitos

**Competência obrigatória:** [Operações Seguras com Arquivos no Terminal](terminal-file-operations.md). Você deve ser capaz de identificar sua localização com `pwd -P`, colocar entre aspas um caminho que contém espaços, criar texto com `printf` e redirecionamento, explicar o que `set -C` (noclobber) recusa, ler um status de saída imediatamente com `$?`, comparar arquivos com `cmp` e remover arquivos do laboratório pelo nome explícito com `rm -i` e `rmdir`. Aquele módulo também executou pequenos blocos `if`, cadeias `&&` e um shell filho como “verificações de segurança”. Este módulo ensina essas construções como uma capacidade em que você é avaliado.

[Acesso Local e Segredos de Teste](local-access-and-secrets.md) e [Gerenciamento de Mudanças Locais com Git](git-change-management.md) **não** são obrigatórios. O bit de permissão de execução é explicado aqui; você só precisa saber ler modos como `-rw-------`, como praticou no pré-requisito.

Ambiente necessário:

- Um computador local com Linux ou macOS, com `/bin/sh` e os utilitários `env`, `pwd`, `ls`, `mkdir`, `cat`, `printf`, `cp`, `cmp`, `rm`, `rmdir`, `test`, `chmod`, `od` e `sh`. `cd`, `umask`, `set`, `export` e `exit` são comandos internos (built-ins) do shell.
- Uma conta de usuário comum e um diretório local, pessoal e gravável, no qual criar o laboratório, como no [passo a passo do diretório inicial](terminal-file-operations.md#encontre-um-diretório-inicial) do pré-requisito. Evite diretórios compartilhados, sincronizados, de produção ou de repositórios.
- Um **editor de texto puro** à sua escolha, capaz de salvar um arquivo no diretório do laboratório. Tanto um editor de terminal quanto um editor gráfico de código ou de texto servem; você não precisa instalar nada específico. Um processador de texto não é adequado. Veja [Texto puro, finais de linha e editores](#texto-puro-finais-de-linha-e-editores).

Não é necessário ter conta de nuvem, acesso à rede, serviço pago, Docker, instalação de pacotes nem acesso de administrador. Os comandos usam a sintaxe do shell POSIX, sem recursos exclusivos do Bash. A redação das mensagens de diagnóstico, alguns status de saída produzidos pelo próprio shell e o formato das listagens podem variar entre sistemas; o módulo indica onde isso acontece. As mensagens impressas pelo shell e pelos utilitários dependem da implementação, da versão dela e da configuração de idioma do seu sistema (o locale); por isso, uma mensagem citada neste módulo pode ter outra redação no seu sistema ou aparecer em outro idioma. Identifique um resultado pelo status de saída e pelo estado dos seus arquivos, não pela redação exata. Os scripts que você escreve aqui imprimem suas próprias mensagens fixas, em inglês, em qualquer sistema.

Execute os blocos em ordem e inspecione cada resultado. Não cole a lição inteira como se fosse um script: alguns comandos falham de propósito e os pedidos de confirmação de exclusão precisam da sua resposta. Pare diante de qualquer falha **inesperada**, conforme definido abaixo. Todas as escritas do exercício devem ficar dentro do diretório de laboratório recém-criado.

Três situações podem parecer iguais, mas significam coisas diferentes:

- **Uma falha esperada** faz parte do exercício. O módulo a anuncia com antecedência, sob um rótulo como **Falha intencional esperada** ou em um ponto de verificação. Compare o seu resultado com a descrição e continue.
- **Uma linha `STOP` impressa** vem de um bloco do laboratório cuja própria verificação de segurança falhou. O bloco já pulou os comandos que faltavam.
- **Uma instrução de parar** no texto vale quando o seu resultado não corresponde à descrição, quando aparece uma linha `STOP` ou quando você vê um caminho ou um arquivo que não reconhece.

Nos dois últimos casos, parar significa: não executar mais nenhum comando do módulo, não repetir o bloco e não apagar nem sobrescrever nada para fazer um passo dar certo. Inspecione com comandos que apenas leem, como `pwd -P`, `ls -a` e `cat`, encontre a causa e continue somente a partir de um estado que você consiga explicar. Se não conseguir explicar o estado, use [retomar uma sessão interrompida](#retomar-uma-sessão-interrompida) ou a [limpeza](#limpeza-após-a-avaliação). O guia [Comece aqui](../../../start-here.pt-BR.md#como-inserir-um-bloco-de-código) explica como inserir blocos de código, e [O que significa STOP](../../../start-here.pt-BR.md#o-que-significa-stop) explica, para o curso inteiro, as falhas esperadas, as linhas `STOP`, como parar e como pedir ajuda. As instruções deste módulo valem além dessas, nos pontos em que aparecem.

## Objetivos de aprendizagem

Ao final, você será capaz de:

- **O1 — Executar:** criar um script em texto puro no laboratório e executá-lo com `sh ./name.sh` e, depois de adicionar a permissão de execução do proprietário, como `./name.sh`. Explicar o papel da primeira linha, por que o `./` é necessário e como uma falha de busca do comando, uma falha de permissão de execução e uma falha de interpretador diferem nas evidências que deixam.
- **O2 — Parametrizar:** usar parâmetros posicionais e variáveis com as aspas corretas, demonstrar que um argumento entre aspas que contém um espaço continua sendo um único argumento, enquanto uma expansão sem aspas é dividida e pode ser comparada com nomes de arquivos, mostrar que variáveis exportadas chegam a um processo filho, enquanto um filho não consegue alterar as variáveis do pai, e mostrar que uma opção do shell como `set -C` não é herdada por um script.
- **O3 — Validar e informar:** fazer um script conferir a quantidade de argumentos e o rótulo (label) antes de alterar qualquer coisa, escrever as mensagens de erro no erro padrão e sair com status `2` para chamada ou entrada inválida, `1` para uma operação recusada ou que falhou e `0` somente depois que cada passo que altera algo foi verificado.
- **O4 — Proteger e reexecutar:** fazer um script se recusar a substituir um destino existente ou um artefato parcial deixado por uma execução anterior que falhou, demonstrar que uma execução repetida é recusada e não altera nada, distinguir *seguro para reexecutar* de *idempotente* e explicar por que `set -e` não é um mecanismo de segurança suficiente.
- **O5 — Diagnosticar e limpar:** encontrar a causa do comportamento de um script defeituoso a partir de evidências observáveis (status, mensagem, estado do diretório e bytes do arquivo), listar cada artefato que a execução de um script criou e remover apenas artefatos do próprio laboratório, pelo nome explícito.

## Conceitos fundamentais

### Um script é um arquivo de comandos

Um script de shell é um arquivo de texto puro que contém comandos do shell. Quando um shell o executa, ele lê o arquivo e executa os comandos em ordem, exatamente como se você os tivesse digitado, com uma diferença importante: ninguém está olhando entre uma linha e outra. Um comando que falha não pausa o script. A menos que o script verifique o resultado, ele continua na linha seguinte.

O hábito do pré-requisito vale sem mudanças: antes de executar um script, leia-o e preveja o que cada linha vai fazer. Isso inclui scripts escritos por outras pessoas. Executar um script que você não leu é o mesmo que digitar comandos que você não leu.

### A escolha do interpretador e a busca do comando

Há duas formas comuns de executar um script:

- `sh ./hello.sh` indica o interpretador explicitamente. O programa `sh` lê o arquivo. O arquivo precisa de permissão de leitura, mas não de execução.
- `./hello.sh` pede ao sistema que execute o próprio arquivo. O arquivo precisa do bit de permissão de **execução**, mostrado como `x` em uma listagem longa. `chmod u+x ./hello.sh` adiciona a permissão de execução somente para o proprietário (`u`). Quando o arquivo começa com uma linha como `#!/bin/sh`, os sistemas comuns, entre eles Linux e macOS, usam como interpretador o programa indicado nessa linha. Essa primeira linha costuma ser chamada de *shebang*. O POSIX declara que os resultados de uma primeira linha que começa com `#!` não são especificados; portanto, trate isso como comportamento comum, não como uma garantia do padrão.

Quando o nome de um comando contém uma barra, como em `./hello.sh`, o shell executa exatamente aquele arquivo. Quando não contém barra, como em `hello.sh`, o shell procura um comando interno e depois busca nos diretórios listados na variável `PATH`. O diretório do seu laboratório não é um deles; por isso, o nome sozinho normalmente não é encontrado. É por isso que os scripts deste laboratório são executados com `./`. Nunca altere o `PATH` para facilitar a execução de um script do laboratório.

Três falhas diferentes podem parecer iguais; aprenda a separá-las pelas evidências:

| Falha | Causa típica | Evidência a coletar |
| --- | --- | --- |
| Falha de busca do comando | Um nome sem `/` que nenhum diretório do `PATH` contém | O POSIX exige o status `127` para um comando que não é encontrado. O nome não tem `/`. |
| Falha de permissão de execução | `./name.sh` sem o bit de execução, ou um sistema de arquivos que proíbe execução | O POSIX exige o status `126` para um comando que é encontrado, mas não pode ser executado. `ls -l` mostra o modo. |
| Falha de interpretador | A primeira linha indica um programa que não existe, por exemplo porque a linha termina com um retorno de carro invisível | O arquivo existe e é executável, mas a execução direta falha. As mensagens e os status dependem do shell e do sistema: o shell pode informar que o próprio script é “not found” (não encontrado), com `127`, ou informar um “bad interpreter” (interpretador inválido), muitas vezes com `126`. `od -c` mostra os bytes da primeira linha. |

O texto das mensagens não é padronizado, e o status sozinho pode enganar: um status `127` para um arquivo que claramente existe aponta para o interpretador, não para o arquivo. Alguns sistemas montam diretórios com uma restrição de execução, muitas vezes chamada de `noexec`. Em um sistema de arquivos assim, `./name.sh` falha mesmo depois de `chmod u+x`. Nesse caso, use `sh ./name.sh`, registre a observação e não tente mudar a forma como os sistemas de arquivos são montados.

### Texto puro, finais de linha e editores

Um script precisa ser **texto puro**: somente os caracteres que você digitou, sem formatação. Processadores de texto e alguns editores em modo de texto formatado (rich text) gravam formatação, e muitos trocam as aspas retas (`'` e `"`) por aspas tipográficas, que o shell não reconhece. Use aspas ASCII retas.

As linhas precisam terminar com um caractere de avanço de linha (line feed, LF), que `od -c` mostra como `\n`. Arquivos salvos com finais de linha do Windows terminam cada linha com um retorno de carro (carriage return, CR) seguido de um avanço de linha (CR LF, mostrado como `\r  \n`). O shell trata o retorno de carro como parte da linha; assim, `#!/bin/sh` seguido de um retorno de carro indica um programa que não existe. `od -c` mostra todos os bytes de um arquivo, inclusive os invisíveis; `\r` é um retorno de carro. Neste módulo, você o usa para diagnosticar um problema, não como um passo de rotina para todo arquivo.

Os editores diferem em mais dois pontos que afetam este laboratório:

- Alguns editores criam **arquivos de backup ou de swap** ao lado do arquivo que você edita, por exemplo um nome terminado em `~` ou um nome que começa com `.` e termina em `.swp`. Eles também são artefatos do laboratório. A limpeza lista o conteúdo dos diretórios com `ls -a` e trata esses arquivos individualmente, pelo nome.
- Um editor gráfico é um programa separado. Ele não herda o `umask 077` do shell do laboratório; por isso, um arquivo criado por ele pode receber um modo como `-rw-r--r--` em vez de `-rw-------`. Os scripts deste laboratório não contêm segredos, então aqui isso é aceitável, mas mostra que a máscara protege somente o que aquele shell e os filhos dele criam.

### Variáveis, aspas, divisão em palavras e expansão de nomes de caminho

`label=demo` atribui um valor. Não há espaços em volta do `=`. `"$label"` expande o valor. Sem as aspas duplas, o shell aplica mais dois passos ao valor expandido:

1. **Divisão em palavras (word splitting):** o valor é dividido em argumentos separados nos espaços, nas tabulações e nas quebras de linha. `release notes` vira dois argumentos.
2. **Expansão de nomes de caminho (pathname expansion):** cada palavra resultante que contém um caractere de padrão, como `*` ou `?`, é substituída pelos nomes dos arquivos que correspondem ao padrão, quando existe algum. Um `*` sem aspas pode virar a lista dos arquivos do diretório atual.

Os dois passos são aplicados ao *resultado* da expansão; portanto, o efeito depende de dados que o script não controla. É por isso que toda expansão neste módulo fica entre aspas duplas: `"$label"`, `"$1"`, `"$#"`. As aspas simples mantêm o texto completamente literal; as aspas duplas permitem a expansão, mas mantêm o resultado como um único argumento.

**Substituição de comando (command substitution).** `$(command)` executa o comando que está dentro dos parênteses e é substituído pela saída desse comando. O pré-requisito a usou em `lab_root=$(pwd -P)`, que guardou a saída de `pwd -P` em uma variável. Escrita entre aspas duplas, como em `"$(pwd -P)"`, a saída continua sendo um único argumento. O comando de dentro tem um status de saída próprio. Em uma atribuição simples como `lab_root=$(pwd -P)`, esse status passa a ser o status da atribuição, e é por isso que o bloco de preparação consegue verificá-lo. Quando a saída é usada como parte de outro comando, o status que você lê depois pertence a esse outro comando.

### Ambiente e herança

Todo programa em execução, chamado de processo, recebe sua própria cópia de um conjunto de variáveis chamado **ambiente** (environment). Uma variável do shell só faz parte desse conjunto depois que você a marca com `export`. Quando um shell inicia um processo filho, o filho recebe uma cópia das variáveis exportadas. A cópia tem mão única: um filho pode alterar a própria cópia, mas nunca as variáveis do pai. `export name=value` faz as duas coisas em um só passo: atribui o valor e marca a variável para exportação. `export` é um comando com status de saída próprio, e esse status informa se a exportação funcionou, não como o valor foi produzido.

`name=value command` define uma variável somente no ambiente daquele único comando. Isso não altera a variável no shell atual. O pré-requisito usou essa forma: `env ENV= HISTFILE= /bin/sh` iniciou um shell filho com duas variáveis definidas com valores vazios, apenas para aquele shell.

As **opções** do shell seguem a mesma regra. `set -C` no shell do laboratório protege os comandos digitados naquele shell. Um script executado como `sh ./name.sh` ou `./name.sh` é um novo processo de shell e começa sem essa opção. Se um script precisa do noclobber, é o próprio script que deve ativá-lo.

### Argumentos

As palavras que vêm depois do nome de um script são os seus **parâmetros posicionais**. `$1` é o primeiro argumento, `$2` o segundo, e `$#` é a quantidade de argumentos. `"$@"` se expande em todos os argumentos, cada um mantido separado; este módulo o menciona, mas não o usa.

As aspas são necessárias em dois lugares. Na chamada, `./make-handoff.sh 'release notes'` passa um argumento; sem as aspas, passa dois. Dentro do script, `"$1"` mantém intacto esse único argumento; um `$1` sem aspas o dividiria de novo.

### Status, decisões e erro padrão

Todo comando termina com um **status de saída** (exit status): `0` significa sucesso, e qualquer outro valor significa algum tipo de falha que precisa ser interpretado. O shell usa os status para tomar decisões:

- `test` (também escrito `[ … ]`) verifica uma condição e informa o resultado apenas por meio do seu status. Por exemplo, `test "$#" -ne 1` tem sucesso quando a quantidade de argumentos não é 1, e `test -e ./path` tem sucesso quando o caminho existe.
- `if command; then … else … fi` escolhe um ramo conforme o status do comando.
- `! command` inverte um status: sucesso vira falha e falha vira sucesso.
- `a && b` executa `b` somente se `a` teve sucesso. `a || b` executa `b` somente se `a` falhou.
- `exit 2` encerra o script com status `2`.

Os scripts deste módulo usam um contrato declarado: `0` para uma operação bem-sucedida e verificada, `1` para uma falha operacional ou uma recusa e `2` para chamada inválida ou entrada inválida. Essas são escolhas do próprio script.

Mantenha três coisas separadas. A primeira é o status de um comando dentro do script. A segunda é o status final do script: o valor passado a `exit` ou, quando o script chega ao fim sem `exit`, o status do último comando que ele executou. A terceira é um erro que faz o shell parar de ler o script. Um comando que não é encontrado recebe o status `127`, mas isso, por si só, não encerra o script: como depois de qualquer outro comando que falha, o script continua na linha seguinte, a menos que verifique o status. Já um erro de sintaxe faz o shell parar, com um status que o shell escolhe, e um erro de redirecionamento em certos comandos internos pode fazer o mesmo. Alguns shells usam `2` para esses erros; portanto, um status `2` sozinho não prova que a sua validação foi executada. Leia também a mensagem.

As mensagens destinadas a pessoas vão para o **erro padrão** (standard error), um fluxo de saída separado, com `>&2`. Os resultados normais vão para a saída padrão (standard output). Assim, quem chama o script pode guardar ou descartar cada fluxo separadamente. `command >/dev/null` descarta somente a saída padrão: `/dev/null` é um arquivo especial que descarta tudo o que é escrito nele. Uma mensagem de erro que continua aparecendo está no erro padrão.

### Valide primeiro com case

Um script deve conferir toda a sua entrada **antes** de alterar qualquer coisa. Uma recusa que não altera nada é fácil de diagnosticar e segura de repetir. Um script que falha depois de já ter alterado algo deixa um artefato parcial que alguém precisa inspecionar.

O script guiado aceita um **rótulo** (label) e o usa como nome de diretório. Uma instrução `case` compara um valor com padrões de texto:

```text
case "$label" in
  '' | */* | -* | .*)
    (refuse)
    ;;
esac
```

Os padrões são testados contra o texto de `$label`. `''` corresponde a um rótulo vazio. `*/*` corresponde a qualquer rótulo que contenha uma barra, porque, em um padrão de `case`, `*` corresponde a quaisquer caracteres, inclusive `/`. `-*` corresponde a um rótulo que começa com hífen, e `.*` a um rótulo que começa com ponto, o que inclui `.` e `..`. `|` separa as alternativas, `)` encerra a lista de padrões e `;;` encerra o ramo.

Os padrões de `case` usam os mesmos caracteres `*` e `?` da expansão de nomes de caminho, mas fazem outra coisa: eles apenas **comparam texto**. Nunca olham para o sistema de arquivos e nunca selecionam arquivos. O valor depois de `case` também não é dividido em palavras nem expandido em nomes de arquivos. A expansão de nomes de caminho só acontece quando uma palavra sem aspas, em um comando, contém caracteres de padrão.

**O que esta regra de rótulo garante:** se o script for executado a partir do diretório pretendido, o rótulo indica exatamente uma entrada de diretório diretamente dentro de `./handoffs`. Ele não pode ser vazio, não pode alcançar outro diretório por meio de `/` ou `..`, não pode ser oculto e não pode ser confundido com uma opção de comando por um comando posterior.

**O que ela não garante:** que o script seja executado a partir do diretório certo; que o rótulo contenha apenas caracteres imprimíveis (ele ainda pode conter uma tabulação ou uma quebra de linha); que o nome esteja dentro dos limites de tamanho do sistema; que `./handoffs` seja um diretório de verdade, e não um link simbólico para outro lugar; ou que dois rótulos que diferem apenas entre maiúsculas e minúsculas sejam diferentes em um sistema de arquivos que não distingue maiúsculas de minúsculas. Uma regra de validação cobre o que ela declara, nada mais.

### Recuse, não sobrescreva

Duas ferramentas do pré-requisito recusam em vez de substituir:

- `mkdir` sem `-p` falha quando o nome já existe, e também quando o diretório pai não existe. Por isso, um script executado a partir de um diretório sem `./handoffs` falha antes de criar qualquer coisa. Isso não é confinamento: em qualquer outro diretório que por acaso contenha um diretório `handoffs`, o mesmo script criaria sua saída ali. Conferir onde você está antes de executar um script continua sendo responsabilidade sua.
- `set -C` faz um redirecionamento comum com `>` falhar se o alvo for um arquivo regular existente. O próprio script ativa essa opção.

Um script também pode verificar antes: `test -e ./archive/x.txt` diz se existe algo naquele caminho. Esse é um padrão de **verificar e depois agir** (check-then-act): entre a verificação e a ação, outro programa poderia criar ou remover o caminho. Em um laboratório com uma única pessoa isso não acontece, mas o padrão não protege contra mudanças concorrentes ou hostis. O POSIX.1-2024 pede que os shells façam a verificação de existência do noclobber e a criação do arquivo como um único passo atômico; este módulo não depende disso, não testa condições de corrida e não afirma nada sobre links simbólicos que apontam para outros arquivos.

Uma operação que falha pode deixar um **artefato parcial**, como um diretório criado logo antes de uma escrita falhar. Um script seguro se recusa a agir quando encontra um artefato parcial. A recusa protege o script, mas não repara nada. Uma pessoa precisa inspecionar o artefato e decidir. Este módulo nunca acrescenta exclusão automática a um script.

Duas propriedades são fáceis de confundir:

- **Seguro para reexecutar:** executar o script de novo com a mesma entrada não causa estrago. Aqui, a segunda execução é recusada com status `1` e não altera nada.
- **Idempotente:** executar o script de novo chega ao mesmo estado final e informa sucesso, por exemplo reconhecendo que o resultado correto já existe.

Este módulo exige a primeira propriedade. A idempotência é útil, mas provar que um resultado existente é o correto exige mais verificações do que um script de Fundamentos deveria carregar.

### O que o set -e não faz

`set -e` (errexit) pede ao shell que saia quando um comando falha. Muitos scripts começam com ele, e ele pode ser uma verificação adicional útil. Não é um mecanismo de segurança, por dois motivos.

Primeiro, o POSIX define lugares em que uma falha **não** interrompe o script, porque o shell está usando o status para tomar uma decisão:

- a condição de um `if` (e de `elif`, `while` e `until`);
- qualquer comando de uma lista `&&` ou `||`, exceto o último;
- um comando negado com `!`.

Um comando que falha em `cp a b && printf 'copied\n'` não interrompe o script. O `printf` não é executado, mas o script continua na linha seguinte e, se um comando posterior tiver sucesso, o script termina com status `0`. Uma substituição de comando que falha dentro de um `export`, como em `export result="$(cat missing)"`, também passa despercebida. Primeiro o shell executa `cat missing` para produzir o valor; `cat` falha e não imprime nada na saída padrão. Depois `export` é executado com um valor vazio e tem sucesso; assim, o status da linha inteira é `0`. Esse `0` diz apenas que o `export` funcionou. Não é evidência confiável de que o comando dentro de `$(…)` teve sucesso.

Segundo, `set -e` reage somente a status diferentes de zero. Um comando que tem sucesso fazendo a coisa errada, como imprimir uma variável vazia por causa de um nome digitado errado ou copiar o arquivo errado, não lhe dá nada a que reagir.

Além disso, os shells já divergiram nos detalhes. Por isso, os scripts deste módulo verificam cada passo importante explicitamente com `if` e informam seu próprio status. `set -e` não substitui essas verificações nem substitui um projeto que valida a entrada primeiro e se recusa a sobrescrever.

## Recursos recomendados

Use-os para conferir um detalhe enquanto trabalha, não como uma lista de leitura a terminar antes. Todas as páginas abaixo foram abertas e revisadas em **2026-12-07**. Elas podem ser lidas gratuitamente e sem conta. Os recursos estão em inglês.

| Recurso e publicador | Leia para | Escopo e limitações |
| --- | --- | --- |
| [Shell Command Language — The Open Group](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html) | A descrição normativa do shell: [expansões de palavras](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html#tag_19_06), [redirecionamento com noclobber](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html#tag_19_07_02), [status de saída dos comandos](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html#tag_19_08_02), [busca de comandos](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html#tag_19_09_01_04) e a [instrução case](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html#tag_19_09_04_05); O1–O4 | POSIX.1-2024 (IEEE Std 1003.1-2024, Issue 8). Um padrão denso: leia a seção indicada, não o capítulo inteiro. Ele descreve o comportamento exigido, não o de algum shell instalado específico |
| [set](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html#set), [export](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html#export) e [exit](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html#exit) — The Open Group | Onde `set -e` é ignorado, o que `set -C` recusa, o status de `export` e como `exit` escolhe um status; O3/O4 | Mesma edição. `set -o pipefail` também aparece ali; este módulo não usa pipelines |
| [chmod](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/chmod.html), [od](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/od.html) e [sh](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/sh.html) — The Open Group | Modos simbólicos como `u+x`, como `od -c` mostra `\r` e como `sh` lê um arquivo de script; O1/O5 | Mesma edição. As páginas de manual locais, como `man od`, descrevem as versões instaladas no seu sistema; pressione `q` para sair do paginador |

Essa é a edição atual do padrão. [Operações Seguras com Arquivos no Terminal](terminal-file-operations.md#recursos-recomendados) cita a edição anterior, de 2017, para os seus utilitários; nada daquilo de que este módulo depende difere entre as duas edições de um modo que afete estes exercícios. A revisão das fontes estabelece a intenção documentada, não que este laboratório foi executado com sucesso no seu sistema.

## Laboratórios práticos

### Praticar: construir um script de entrega que recusa entradas inseguras

**Objetivo:** escrever o `make-handoff.sh`, que cria `./handoffs/<label>/notes.txt` (uma entrega, ou handoff) a partir de um único rótulo validado. Mostrar que uma entrada inválida é recusada antes de qualquer mudança, que uma entrega existente nunca é substituída e que executar de novo é seguro. Durante o laboratório, você também observa como os scripts são encontrados e executados, como os argumentos e o ambiente chegam a um script e o que `set -e` deixa passar. Objetivos de aprendizagem: O1–O5.

Alguns blocos abaixo estão marcados como **infraestrutura do laboratório**. Eles criam arquivos fornecidos, exatamente como estão, para que todos trabalhem a partir do mesmo material. A sintaxe deles não é avaliada, mas o módulo diz o que cada um cria. Todos os scripts, mensagens e linhas `STOP` deste módulo permanecem em inglês em todas as traduções, para que aquilo que você digita corresponda ao que o módulo descreve.

#### 1. Inicie um shell de laboratório isolado

Comece no diretório pai pessoal que você escolheu para o pré-requisito (veja o [passo a passo do diretório inicial](terminal-file-operations.md#encontre-um-diretório-inicial) dele). Execute `pwd -P` e confirme primeiro a localização. Depois, inicie um shell filho, exatamente como no pré-requisito. Os valores vazios suprimem um arquivo de inicialização `ENV` e o histórico persistente apenas neste shell filho; você vai ver por que isso funciona no passo 3.

```sh
env ENV= HISTFILE= /bin/sh
```

No novo shell, crie o laboratório e entre nele. Este é o padrão de preparação do pré-requisito, com outro nome de diretório.

```sh
umask 077
set -C
unset lab_root
if mkdir ./shell-script-automation-lab &&
   cd ./shell-script-automation-lab &&
   lab_root=$(pwd -P); then
  printf 'Lab root: %s\n' "$lab_root"
  ls -ld .
else
  printf '%s\n' 'STOP: setup failed. Inspect the error before continuing.'
fi
```

**Ponto de verificação:** o caminho impresso termina em `/shell-script-automation-lab`, e o modo do diretório começa com `drwx------`. Registre o caminho de forma privada. Se o nome já existir, não o apague para liberar o nome: use [retomar uma sessão interrompida](#retomar-uma-sessão-interrompida) se for o laboratório que você registrou, ou escolha outro diretório pai pessoal. Não use `sudo`.

#### 2. Crie a estrutura do laboratório

```sh
mkdir ./bin ./handoffs ./saved
ls -a .
```

**Ponto de verificação:** a listagem mostra `bin`, `handoffs` e `saved`. `bin` guarda os scripts, `handoffs` guarda o que o `make-handoff.sh` cria, e `saved` guarda as cópias e os arquivos de sonda usados nas comparações. Durante o laboratório guiado, nada mais é escrito fora desses três diretórios.

#### 3. Observe a herança do ambiente

Preveja cada valor impresso antes de executar o bloco. Os comandos entre aspas simples não são expandidos pelo shell do laboratório; eles são passados sem alteração a um `sh` filho, que os expande por conta própria. É assim que você vê o que o filho recebeu.

```sh
unset lab_greeting lab_mode
lab_greeting='set in the lab shell'
sh -c 'printf "child sees greeting: [%s]\n" "$lab_greeting"'
export lab_greeting
sh -c 'printf "child sees greeting: [%s]\n" "$lab_greeting"'
```

**Ponto de verificação:** o primeiro filho imprime `[]`, porque `lab_greeting` era apenas uma variável do shell. Depois do `export`, o segundo filho imprime `[set in the lab shell]`.

```sh
lab_mode=temporary sh -c 'printf "child sees mode: [%s]\n" "$lab_mode"'
printf 'lab shell mode: [%s]\n' "$lab_mode"
sh -c 'lab_greeting=changed; printf "child changed greeting to: [%s]\n" "$lab_greeting"'
printf 'lab shell greeting: [%s]\n' "$lab_greeting"
```

**Ponto de verificação:** o filho vê `[temporary]`, mas a `lab_mode` do shell do laboratório continua vazia: a atribuição valeu apenas para aquele único comando. O segundo filho altera a própria cópia para `[changed]`, enquanto o shell do laboratório continua imprimindo `[set in the lab shell]`. Um filho não consegue alterar o pai.

As opções também não são herdadas. O próximo bloco escreve somente em um arquivo de sonda criado para essa finalidade em `./saved`.

```sh
printf '%s\n' 'original probe text' > ./saved/noclobber-probe.txt
printf '%s\n' 'second write' > ./saved/noclobber-probe.txt
printf 'Lab shell write status: %s\n' "$?"
sh -c 'printf "%s\n" "child write" > ./saved/noclobber-probe.txt'
printf 'Child write status: %s\n' "$?"
cat ./saved/noclobber-probe.txt
sh -c 'set -C; printf "%s\n" "guarded child write" > ./saved/noclobber-probe.txt'
printf 'Guarded child status: %s\n' "$?"
cat ./saved/noclobber-probe.txt
```

**Resultado esperado:** o shell do laboratório recusa a segunda escrita com um status diferente de zero (o valor exato varia entre shells). O shell filho, que não herdou o `set -C`, substitui o texto do arquivo de sonda com status `0`, e `cat` mostra `child write`. O filho que ativa o `set -C` por conta própria é recusado, e o arquivo continua contendo `child write`. Esta é a única sobrescrita proposital do laboratório guiado, e ela afeta somente o arquivo de sonda. O desafio contém mais duas, ambas limitadas a uma única entrada arquivada sintética: o rascunho defeituoso do colega a substitui, e você a restaura a partir de uma cópia salva. Este resultado também explica por que o `make-handoff.sh`, o único script do laboratório guiado que escreve um arquivo por meio de um redirecionamento, ativa o `set -C` por conta própria. Os outros scripts do laboratório guiado apenas imprimem ou leem; portanto, não precisam dele. O rascunho defeituoso do desafio, de propósito, não tem essa proteção.

#### 4. Execute seu primeiro script de três maneiras

Imprima o caminho completo em que você deve salvar o seu primeiro script:

```sh
printf 'Save your script as: %s/bin/hello.sh\n' "$lab_root"
```

No seu editor de texto puro, crie um arquivo novo com exatamente estas duas linhas e salve-o nesse caminho. Digite ou cole as linhas; confira se as aspas são retas e se não há nada antes de `#!`.

```sh
#!/bin/sh
printf '%s\n' 'hello from a script'
```

De volta ao shell do laboratório, inspecione o arquivo antes de executá-lo. Este é o único ponto em que você confere com `od -c` um script que você mesmo escreveu: ele confirma, de uma vez, que o seu editor salva texto puro com finais de linha LF.

```sh
ls -l ./bin/hello.sh
od -c ./bin/hello.sh
```

**Ponto de verificação:** cada linha termina com `\n` e não aparece nenhum `\r`. As aspas aparecem como caracteres `'`, não como sequências numéricas de bytes, como `342 200 231`, que indicariam aspas tipográficas. No macOS, `od -c` pode, em vez disso, mostrar uma aspa tipográfica como o próprio caractere curvo seguido de `**  **`; isso também significa que a aspa não é reta. O modo não tem `x`. Se foi o seu editor que criou o arquivo, o modo pode mostrar permissão de leitura para outros, como explicado em [Texto puro, finais de linha e editores](#texto-puro-finais-de-linha-e-editores). Se você vir `\r`, bytes numéricos no lugar das aspas ou `**`, mude as configurações do editor para texto puro com finais de linha LF, salve de novo e repita esta verificação.

Agora preveja o resultado e, então, execute cada par de linhas:

```sh
sh ./bin/hello.sh
printf 'Explicit interpreter status: %s\n' "$?"
./bin/hello.sh
printf 'Direct run status: %s\n' "$?"
hello.sh
printf 'Name-only status: %s\n' "$?"
```

**Falhas intencionais esperadas:** `sh ./bin/hello.sh` imprime `hello from a script` com status `0`. `./bin/hello.sh` é recusado porque o arquivo não é executável; o status deve ser `126`. `hello.sh` não é encontrado, porque um nome sem `/` é procurado somente no `PATH`; o status deve ser `127`. As mensagens variam entre shells. Se a execução só pelo nome encontrar outro programa, pare e registre o fato; não altere o `PATH`.

```sh
chmod u+x ./bin/hello.sh
ls -l ./bin/hello.sh
./bin/hello.sh
printf 'Direct run status: %s\n' "$?"
```

**Ponto de verificação:** as permissões do proprietário agora incluem `x`, e nada mais mudou no modo. A execução direta imprime a mensagem com status `0`. Se ela ainda falhar com `126`, o seu sistema de arquivos talvez proíba execução (veja [A escolha do interpretador e a busca do comando](#a-escolha-do-interpretador-e-a-busca-do-comando)). Registre isso, continue com `sh ./bin/...` em todos os pontos em que este módulo executa um script diretamente e não altere montagens nem permissões fora do laboratório. Essa observação registrada é aceita como evidência para o O1; os [critérios de conclusão](#critérios-de-conclusão) dizem o que registrar.

#### 5. Observe um script com finais de linha do Windows

O próximo bloco é **infraestrutura do laboratório**. Ele escreve um script fornecido, de duas linhas, cujas linhas terminam com CR LF, como poderia acontecer com um arquivo salvo por um editor no Windows. O `printf` transforma o `\r\n` do seu formato nesses dois bytes.

```sh
printf '%s\r\n' '#!/bin/sh' 'printf "%s\n" "crlf demo"' > ./bin/crlf-demo.sh
chmod u+x ./bin/crlf-demo.sh
od -c ./bin/crlf-demo.sh
```

**Ponto de verificação:** `od -c` mostra `\r  \n` no fim das duas linhas. Preveja o resultado e, então, execute:

```sh
./bin/crlf-demo.sh
printf 'Direct run status: %s\n' "$?"
sh ./bin/crlf-demo.sh
printf 'Explicit interpreter status: %s\n' "$?"
```

**Falha intencional esperada:** a execução direta falha, embora o arquivo exista e seja executável, porque a primeira linha indica `/bin/sh` seguido de um retorno de carro, o que não é um programa. Dependendo do seu shell e do seu sistema, a mensagem pode informar que o script é “not found” ou dizer “required file not found” (arquivo necessário não encontrado), muitas vezes com status `127`, ou informar um “bad interpreter”, muitas vezes com status `126`. Não espere texto nem status idênticos. Se o passo 4 mostrou que o seu sistema de arquivos proíbe execução, esta execução direta falha com o mesmo erro de permissão e status `126` e não consegue mostrar a falha de interpretador; registre isso e baseie-se na evidência do `od -c`. A execução explícita com `sh` pode parecer funcionar: o `sh` trata a primeira linha como um comentário, e o retorno de carro que sobra na saída é invisível. Registre as duas observações. São os bytes, não a mensagem, que identificam a causa.

#### 6. Veja como as aspas mudam os argumentos

O próximo bloco é **infraestrutura do laboratório**. Ele cria um script fornecido que imprime os próprios argumentos. As linhas entre `<<'EOF'` e o `EOF` final são escritas no arquivo exatamente como aparecem; as aspas em volta do primeiro `EOF` impedem que o shell do laboratório expanda os `$` que estão nelas. Cole o bloco inteiro de uma vez e leia o arquivo em seguida.

```sh
cat > ./bin/show-args.sh <<'EOF'
#!/bin/sh
printf 'Argument count: %s\n' "$#"
printf 'First argument, quoted: [%s]\n' "$1"
printf 'First argument, unquoted:'
printf ' [%s]' $1
printf '\n'
EOF
cat ./bin/show-args.sh
```

**Ponto de verificação:** o arquivo contém as seis linhas que ficam entre os marcadores. A quinta linha, de propósito, deixa `$1` sem aspas. A partir da raiz do laboratório, preveja a saída de cada comando e, então, execute-os:

```sh
pwd -P
sh ./bin/show-args.sh release notes
sh ./bin/show-args.sh 'release notes'
sh ./bin/show-args.sh '*'
```

**Resultado esperado:** sem aspas na chamada, o script recebe dois argumentos, e `$1` é `release`. Com aspas, ele recebe um único argumento, `release notes`; a linha com aspas o mostra intacto, e a linha sem aspas o divide em `[release]` e `[notes]`. Com `'*'`, a linha com aspas mostra `[*]`, enquanto a linha sem aspas mostra `[bin] [handoffs] [saved]`: o `*` sem aspas foi substituído pelos nomes do diretório atual. Isso é a expansão de nomes de caminho. Ela só aconteceu aqui porque você executou o script a partir da raiz verificada do laboratório, onde os nomes são conhecidos. Não execute este script com caracteres de padrão em nenhum outro diretório.

**Ponto de pausa sugerido (opcional).** Se você quiser dividir o módulo em duas sessões, este é um lugar conveniente. Nada de novo é necessário: mantenha o seu registro privado do caminho do laboratório, deixe o diretório do laboratório no lugar e, quando voltar, siga [Retomar uma sessão interrompida](#retomar-uma-sessão-interrompida) antes do passo 7. Você também pode continuar sem pausa.

#### 7. Escreva o make-handoff.sh

Leia o script a seguir por inteiro e, antes de digitá-lo, preveja o comportamento dele para estas entradas: nenhum argumento, dois argumentos, um rótulo vazio, `../escape`, `-x`, `.hidden` e `release notes` executado duas vezes. Escreva suas previsões nas suas anotações.

```sh
#!/bin/sh
# make-handoff.sh: create ./handoffs/LABEL/notes.txt for one validated label.
# Exit status: 0 created and checked, 1 refused or failed, 2 invalid invocation.
set -C

if test "$#" -ne 1; then
  printf '%s\n' 'usage: make-handoff.sh LABEL' >&2
  exit 2
fi

label=$1

case "$label" in
  '' | */* | -* | .*)
    printf '%s\n' "make-handoff.sh: invalid label: [$label]" >&2
    exit 2
    ;;
esac

if ! mkdir "./handoffs/$label"; then
  printf '%s\n' "make-handoff.sh: refused: cannot create ./handoffs/$label" >&2
  exit 1
fi

if ! printf '%s\n' "handoff=$label" 'status=draft' > "./handoffs/$label/notes.txt"; then
  printf '%s\n' "make-handoff.sh: could not write ./handoffs/$label/notes.txt" >&2
  exit 1
fi

printf '%s\n' "created ./handoffs/$label/notes.txt"
exit 0
```

Como ele é construído:

- As linhas que começam com `#`, depois da primeira, são comentários. O cabeçalho declara o contrato; assim, quem lê conhece os status sem precisar ler o código.
- `set -C` protege os redirecionamentos do próprio script, porque a opção do shell do laboratório não é herdada.
- A quantidade de argumentos é conferida primeiro; o rótulo, em segundo lugar. As duas recusas saem com `2` antes que qualquer coisa seja criada.
- `label=$1` é uma atribuição, que não sofre divisão em palavras; todo uso posterior fica entre aspas.
- `if ! mkdir …` recusa com `1` quando o diretório existe ou não pode ser criado. `mkdir` sem `-p` também falha quando `./handoffs` não existe; assim, executar o script a partir de um diretório que não o contém não cria nada. Isso não impede o script de agir em outro diretório que também contenha um diretório `handoffs`; é por isso que toda execução neste laboratório parte da raiz verificada do laboratório.
- A escrita também é verificada. O script só informa sucesso depois que as duas mudanças tiveram sucesso.

Salve-o como `bin/make-handoff.sh` no laboratório, com o seu editor, e depois:

```sh
chmod u+x ./bin/make-handoff.sh
ls -l ./bin/make-handoff.sh
```

Antes de executar o script pela primeira vez, imprima-o com `cat ./bin/make-handoff.sh` e compare-o com a listagem, linha por linha. Confira quatro coisas em especial: `set -C` está presente; a verificação da quantidade de argumentos e a verificação do rótulo com `case` vêm, as duas, antes do `mkdir`; todo `$#`, `$1` e `$label` está entre aspas duplas, com a atribuição `label=$1` como única exceção; e o caminho do `mkdir` e o alvo do redirecionamento começam, ambos, com `./handoffs/`. Corrija qualquer diferença no editor e imprima o arquivo de novo. Não continue enquanto o arquivo não estiver igual à listagem.

Um erro de digitação que tenha ficado pode fazer o shell informar um erro de sintaxe e encerrar o script com um status que o shell escolhe. Se isso acontecer no passo 8, pare, compare de novo o seu arquivo com a listagem, corrija-o e repita a execução afetada.

#### 8. Teste as recusas antes de qualquer mudança

Execute cada comando e, em seguida, leia o status dele. Compare os resultados com as suas previsões.

```sh
ls -a ./handoffs
./bin/make-handoff.sh
printf 'Status: %s\n' "$?"
./bin/make-handoff.sh release notes
printf 'Status: %s\n' "$?"
./bin/make-handoff.sh ''
printf 'Status: %s\n' "$?"
./bin/make-handoff.sh ../escape
printf 'Status: %s\n' "$?"
./bin/make-handoff.sh -x
printf 'Status: %s\n' "$?"
./bin/make-handoff.sh .hidden
printf 'Status: %s\n' "$?"
ls -a ./handoffs
```

**Ponto de verificação:** toda execução imprime uma mensagem e o status `2`. O `release notes` sem aspas é recusado como erro de uso, porque chega como dois argumentos. As duas listagens de `./handoffs` mostram apenas `.` e `..`: nada foi criado. Se alguma dessas execuções criou algo, a sua validação está diferente da listagem: pare, inspecione `ls -a ./handoffs` e `ls -a .`, remova o que a execução criou dentro do laboratório pelo nome exato, com `rm -i` para um arquivo e `rmdir` para um diretório vazio, como no pré-requisito, e corrija o script antes de continuar.

Nada no script o confina ao laboratório: `mkdir` sem `-p`, `set -C` e a regra de rótulo não oferecem confinamento. Estas execuções ficam dentro do laboratório somente porque quatro condições valem ao mesmo tempo: você parte da raiz verificada do laboratório, o laboratório está no estado em que os passos anteriores o deixaram, você usa exatamente as entradas listadas acima e o seu arquivo está igual à listagem, de modo que os dois caminhos começam com `./handoffs/`. Nessas condições, um erro na validação só consegue criar uma entrada dentro do laboratório. Se algum dia você encontrar uma entrada inesperada fora do laboratório, pare. Descubra o que ela é e se foi este exercício que a criou antes de decidir qualquer coisa, e não remova nada sobre o qual você não tenha certeza.

Agora mostre que as mensagens usam o erro padrão:

```sh
./bin/make-handoff.sh >/dev/null
printf 'Status: %s\n' "$?"
```

**Ponto de verificação:** a mensagem de uso continua aparecendo, embora a saída padrão tenha sido descartada, e o status é `2`. Uma mensagem que sumisse aqui teria sido escrita na saída padrão.

#### 9. Crie uma entrega e execute de novo

```sh
./bin/make-handoff.sh 'release notes'
printf 'First run status: %s\n' "$?"
cat './handoffs/release notes/notes.txt'
cp -i './handoffs/release notes/notes.txt' ./saved/release-notes.txt
./bin/make-handoff.sh 'release notes'
printf 'Second run status: %s\n' "$?"
cmp './handoffs/release notes/notes.txt' ./saved/release-notes.txt
printf 'Comparison status: %s\n' "$?"
```

**Ponto de verificação:** a primeira execução informa `created ./handoffs/release notes/notes.txt` com status `0`, e as anotações contêm `handoff=release notes` e `status=draft`. A cópia salva é feita antes da segunda execução, que é recusada pelo `mkdir` com status `1`. A comparação é silenciosa, com status `0`: a nova execução não alterou nada. O script é *seguro para reexecutar*. Ele não é *idempotente*: informa uma recusa, não um sucesso.

Agora simule um artefato parcial deixado por uma execução anterior interrompida: um diretório sem as anotações.

```sh
mkdir ./handoffs/interrupted
./bin/make-handoff.sh interrupted
printf 'Status: %s\n' "$?"
ls -a ./handoffs/interrupted
```

**Ponto de verificação:** o script recusa com status `1`, e o diretório continua vazio. O script se protegeu ao recusar, mas não reparou o artefato parcial. No trabalho real, uma pessoa inspeciona um artefato assim e decide o que fazer. Aqui, ele fica onde está até a [limpeza](#limpeza-após-a-avaliação).

#### 10. Descubra o que o set -e não interrompe

O próximo bloco é **infraestrutura do laboratório**. Ele cria uma demonstração fornecida que começa com `set -e`. Ela apenas lê, e o arquivo que tenta ler, `./saved/missing-input.txt`, nunca é criado neste laboratório. Leia o script e preveja quais linhas serão impressas antes de executá-lo.

```sh
cat > ./bin/set-e-demo.sh <<'EOF'
#!/bin/sh
# Supplied demonstration: reads only, writes nothing.
set -e
cat ./saved/missing-input.txt && printf '%s\n' 'line 4: read succeeded'
if cat ./saved/missing-input.txt; then
  printf '%s\n' 'line 6: read succeeded'
fi
! printf '%s\n' 'line 8: a negated command ran'
export lab_result="$(cat ./saved/missing-input.txt)"
lable='release'
printf 'line 11: label is [%s]\n' "$label"
printf '%s\n' 'set-e-demo.sh: completed'
EOF
cat ./bin/set-e-demo.sh
sh ./bin/set-e-demo.sh
printf 'Status: %s\n' "$?"
```

**Resultado esperado:** `cat` informa três vezes que o arquivo não existe, o script imprime `line 8: a negated command ran`, `line 11: label is []` e `set-e-demo.sh: completed`, e o status é `0`, embora três leituras tenham falhado e um valor estivesse vazio. Relacione cada falha à regra que a deixou passar: a linha 4 é um comando não final de uma lista `&&`; a linha 5 é a condição de um `if`; o status da linha 8 foi invertido por `!`, então ela contou como falha sem interromper o script; na linha 9, a substituição de comando que falhou foi escondida pelo `export` bem-sucedido; a linha 10 escreve `label` errado, então a linha 11 tem sucesso imprimindo o valor errado, vazio.

Agora escreva a alternativa mais segura. Crie `bin/explicit-check.sh` no seu editor:

```sh
#!/bin/sh
if ! cat ./saved/missing-input.txt; then
  printf '%s\n' 'explicit-check.sh: cannot read ./saved/missing-input.txt' >&2
  exit 1
fi
printf '%s\n' 'explicit-check.sh: completed'
exit 0
```

```sh
sh ./bin/explicit-check.sh
printf 'Status: %s\n' "$?"
```

**Ponto de verificação:** o script informa a falha no erro padrão, não imprime `completed`, e o status é `1`. Uma verificação explícita declara o que falhou e o que quem chamou o script deve entender disso.

#### 11. Mantenha o espaço de trabalho para o desafio

Mantenha o mesmo shell aberto e o laboratório no lugar. Continue para o [desafio independente](#desafios-práticos), responda às [perguntas da avaliação](#perguntas) e revise os [critérios de conclusão](#critérios-de-conclusão) antes de voltar para a [limpeza](#limpeza-após-a-avaliação). Não execute os blocos de limpeza enquanto lê adiante.

#### Retomar uma sessão interrompida

Se o shell do laboratório ainda estiver aberto e `test -n "$lab_root"` tiver sucesso, volte com `cd "$lab_root"`, confirme que `pwd -P` imprime o mesmo caminho antes de usar qualquer nome relativo e inspecione o estado usando a tabela abaixo. Caso contrário, se o shell do laboratório foi fechado, inicie um novo primeiro:

```sh
env ENV= HISTFILE= /bin/sh
```

Depois, **substitua o texto de exemplo entre aspas pelo caminho absoluto exato do laboratório que você registrou**, mantendo as aspas. Não adivinhe um caminho.

```sh
unset lab_root
if cd '/replace-with-your-recorded-path/shell-script-automation-lab' &&
   lab_root=$(pwd -P); then
  umask 077
  set -C
  printf 'Resumed lab root: %s\n' "$lab_root"
  ls -ld .
  ls -a . ./bin ./handoffs ./saved
else
  unset lab_root
  printf '%s\n' 'STOP: the recorded lab could not be opened.'
fi
```

**Ponto de verificação:** o caminho impresso corresponde ao seu registro, e as entradas são as que você reconhece. Variáveis como `lab_greeting`, do passo 3, não existem mais em um shell novo; isso é esperado. Pare diante de um caminho inesperado ou de arquivos desconhecidos.

| Estado que você observa | Próxima ação segura |
| --- | --- |
| Faltam alguns dos diretórios `bin`, `handoffs`, `saved` | Crie somente os diretórios que faltam, do passo 2. |
| Um arquivo fornecido dos passos 5, 6 ou 10 já existe | Leia-o com `cat` e compare-o com a listagem. Não execute de novo o bloco que o cria: o noclobber o recusa, e você não deve contornar isso. Se ele estiver diferente, remova somente esse arquivo com `rm -i` e recrie-o. |
| Um script seu existe | Abra-o no seu editor e compare-o com a listagem antes de executá-lo. |
| `./handoffs/release notes` ou `./handoffs/interrupted` existe | Inspecione-os com `ls -a` e `cat`. Executar o `make-handoff.sh` de novo é seguro: ele recusa. Não remova uma entrega para fazer um passo “dar certo”. Recrie `./saved/release-notes.txt` somente se ele estiver faltando. |
| `./challenge` existe | Não execute de novo os blocos de preparação do desafio. Siga [Retomar um desafio interrompido](#retomar-um-desafio-interrompido). |
| Você não consegue estabelecer um estado inicial confiável | Use a [limpeza](#limpeza-após-a-avaliação) para remover os artefatos identificados do laboratório e depois comece do zero. |

#### Limpeza após a avaliação

Use esta seção depois do [desafio](#desafios-práticos), das [perguntas](#perguntas) e da [revisão das evidências](#critérios-de-conclusão), ou para interromper com segurança uma tentativa incompleta. Mantenha um breve resumo das suas observações, com dados sensíveis omitidos, nas suas anotações pessoais, fora do laboratório; não mova arquivos do laboratório para fora dele para guardá-los.

Primeiro, volte à raiz do laboratório que você registrou e inspecione-a. Se aparecer uma linha `STOP` ou se o local não for o seu laboratório, **pare**.

```sh
if test -n "$lab_root" &&
   cd "$lab_root" &&
   test "$(pwd -P)" = "$lab_root"; then
  pwd -P
  ls -a . ./bin ./handoffs ./saved
else
  printf '%s\n' 'STOP: the recorded lab root is empty or does not match your location.'
fi
```

Remova primeiro os artefatos do desafio, usando a [limpeza do desafio](#limpeza-do-desafio). Depois, compare a listagem com o inventário do laboratório guiado: seis scripts em `./bin`, dois diretórios em `./handoffs` (um deles contendo `notes.txt`) e dois arquivos em `./saved`. Se você vir qualquer outra coisa, como um arquivo de backup do editor, identifique-a antes de decidir. Remova um arquivo assim pelo nome exato somente se você souber que ele foi criado neste laboratório, por exemplo pelo seu editor enquanto você editava um script do laboratório. Se não conseguir identificá-lo, pare.

Execute cada comando separadamente, respondendo a cada pergunta somente depois de conferir o alvo. Se você estiver limpando uma tentativa incompleta, alguns destes artefatos nunca foram criados: use a listagem acima como seu inventário e execute somente os comandos cujo alvo a listagem mostra. Se você executar um comando para um nome que a listagem não mostra, um erro dizendo que esse nome não existe é esperado, e nada foi alterado. Qualquer outra falha, como um erro de permissão ou uma pergunta que indica um alvo diferente, é inesperada: pare e inspecione antes de continuar.

```sh
rm -i ./bin/hello.sh
rm -i ./bin/crlf-demo.sh
rm -i ./bin/show-args.sh
rm -i ./bin/make-handoff.sh
rm -i ./bin/set-e-demo.sh
rm -i ./bin/explicit-check.sh
rm -i './handoffs/release notes/notes.txt'
rm -i ./saved/release-notes.txt
rm -i ./saved/noclobber-probe.txt
rmdir './handoffs/release notes' ./handoffs/interrupted
rmdir ./bin ./handoffs ./saved
ls -a .
```

**Ponto de verificação:** a raiz do laboratório contém apenas `.` e `..`. Se `rmdir` informar que um diretório não está vazio, ele ainda assim pode ter removido os outros diretórios indicados: execute `ls -a .`, inspecione o que resta com `ls -a`, remova individualmente apenas artefatos identificados do laboratório e tente `rmdir` de novo nos diretórios que restarem. Não acrescente opções recursivas nem de forçar.

Por fim, saia do laboratório e remova o diretório dele, agora vazio, com a verificação de segurança do pré-requisito. Ela remove o caminho registrado somente depois de confirmar que você está dentro dele e encerra o shell do laboratório somente depois que a remoção é confirmada.

```sh
if test -n "$lab_root" &&
   test "$(pwd -P)" = "$lab_root" &&
   cd .. &&
   rmdir "$lab_root" &&
   test ! -e "$lab_root"; then
  printf '%s\n' 'Lab directory removed.'
  exit
else
  printf '%s\n' 'STOP: cleanup is incomplete. The shell remains open for inspection.'
fi
```

**Ponto de verificação:** `Lab directory removed.` aparece e o shell filho termina. Em caso de falha, o shell continua aberto: execute `pwd -P`, inspecione `ls -a "$lab_root"` se a variável estiver definida e remova pelo nome, a partir da raiz verificada do laboratório, somente os arquivos restantes que você identificou, antes de tentar de novo. Depois de uma limpeza bem-sucedida, volte aos [critérios de conclusão](#critérios-de-conclusão) para finalizar o O5.

## Desafios práticos

### Construir: substituir o script de arquivamento inseguro de um colega

Um colega escreveu o `archive-note.sh`, que copia uma anotação revisada de `./notes/<label>.txt` para `./archive/<label>.txt`. Ele conta que o script rodou sem erros no computador dele. A regra da equipe é: **uma anotação revisada que está arquivada nunca pode ser perdida nem alterada silenciosamente.** O colega acrescenta um pedido: “Se a anotação já estiver arquivada, é só sobrescrever; é mais rápido.”

Sua tarefa: encontrar os defeitos do rascunho a partir de evidências, justificar como uma entrada arquivada existente deve ser tratada e escrever um `archive-note-safe.sh` que atenda ao contrato abaixo. Nenhuma receita de comandos é fornecida para a sua solução.

#### Prepare os arquivos fornecidos do desafio

Os dois blocos a seguir são **infraestrutura do laboratório**. Execute-os a partir da raiz verificada do laboratório. Eles criam um diretório `./challenge` com três anotações revisadas, uma entrada arquivada existente que pertence à equipe, uma cópia salva dessa entrada e o rascunho do colega.

**Execute esta preparação uma única vez.** Primeiro, execute `ls -a .` na raiz verificada do laboratório e confirme que não aparece nenhuma entrada `challenge`. Se `./challenge` já existir, por exemplo porque uma tentativa anterior foi interrompida, não execute os dois blocos de novo. Eles não são seguros para repetir: a linha com `cp -i` ofereceria substituir a cópia salva, sua única referência do estado fornecido, pelo que quer que o diretório de arquivamento contenha agora. Em vez disso, vá para [Retomar um desafio interrompido](#retomar-um-desafio-interrompido).

```sh
mkdir ./challenge ./challenge/notes ./challenge/archive ./challenge/saved
printf '%s\n' 'note=release' 'status=reviewed' > ./challenge/notes/release.txt
printf '%s\n' 'note=release notes' 'status=reviewed' > './challenge/notes/release notes.txt'
printf '%s\n' 'note=ops-review' 'status=reviewed' 'revision=2' > ./challenge/notes/ops-review.txt
printf '%s\n' 'note=ops-review' 'status=reviewed' 'revision=1' 'owner=team' > ./challenge/archive/ops-review.txt
cp -i ./challenge/archive/ops-review.txt ./challenge/saved/ops-review.txt
cmp ./challenge/archive/ops-review.txt ./challenge/saved/ops-review.txt
printf 'Saved copy comparison status: %s\n' "$?"
```

```sh
cat > ./challenge/archive-note.sh <<'EOF'
#!/bin/sh
# archive-note.sh: a colleague's draft. It contains deliberate defects.
# Run it only with the four supplied labels, from the verified challenge directory.
set -e
label=$1
cp ./notes/$label.txt ./archive/$label.txt && printf '%s\n' "archived $label"
printf '%s\n' 'archive-note.sh: done'
EOF
```

**Ponto de verificação:** o status da comparação é `0`. `./challenge` contém `archive-note.sh`, `notes`, `archive` e `saved`. Leia o rascunho antes de executá-lo.

**Limite de segurança do rascunho.** O rascunho não valida o rótulo e deixa expansões sem aspas. Com um rótulo qualquer, ele **não** fica confinado a `./challenge`: um rótulo que contenha `..` ou `/` poderia fazê-lo ler ou escrever em outro lugar, e um rótulo que contenha `*` poderia ser expandido nos nomes de arquivos existentes e copiar ou sobrescrever vários deles. Neste laboratório, ele só é seguro sob duas condições: você o executa a partir do diretório `./challenge` verificado e usa exatamente os quatro rótulos fornecidos abaixo, que não contêm `/`, nem `..`, nem caracteres de padrão. Nunca o execute com nenhum outro rótulo e não teste nele rótulos de travessia de diretórios nem rótulos com padrões.

Entre no diretório do desafio com a localização verificada:

```sh
if test -n "$lab_root" &&
   cd "$lab_root/challenge" &&
   test "$(pwd -P)" = "$lab_root/challenge"; then
  pwd -P
  ls -a . ./notes ./archive
else
  printf '%s\n' 'STOP: could not verify the challenge directory.'
fi
```

Os quatro rótulos fornecidos para o rascunho, executado com `sh ./archive-note.sh LABEL` a partir desse diretório, são: `release`, `'release notes'` (entre aspas na chamada), `missing` (essa anotação não existe; não é preciso apagar nada para criar este caso) e `ops-review` (já existe uma entrada arquivada).

#### Retomar um desafio interrompido

Use este caminho somente quando `./challenge` já existir por causa de uma tentativa anterior. Pule-o em uma primeira tentativa, sem interrupção.

1. **Volte e inspecione, sem alterar nada.** Se o shell do laboratório foi fechado, siga primeiro [Retomar uma sessão interrompida](#retomar-uma-sessão-interrompida). Entre no diretório do desafio com o bloco de verificação acima. Depois, execute `ls -a . ./notes ./archive ./saved`, leia a cópia salva com `cat ./saved/ops-review.txt` e execute `cmp ./archive/ops-review.txt ./saved/ops-review.txt`, lendo o status dele imediatamente. Não execute os blocos de preparação e responda não a qualquer pergunta que ofereça substituir um arquivo.
2. **Decida se a cópia salva é confiável.** Um status `0` do `cmp` mostra apenas que os dois arquivos são iguais agora. Não mostra que algum deles é o original fornecido: se a cópia salva foi substituída depois que o rascunho alterou a entrada arquivada, os dois arquivos são iguais e os dois estão errados. A evidência é o conteúdo. A cópia salva só é confiável se `cat` mostrar exatamente as quatro linhas que o bloco de preparação escreveu na entrada da equipe: `note=ops-review`, `status=reviewed`, `revision=1` e `owner=team`.
3. **Se a cópia salva for confiável,** continue. Um status `1` do `cmp`, ou uma entrada a mais, como `./archive/release.txt`, significa que o rascunho já foi executado: registre o que você observa e continue com a restauração da tarefa 2. Se nada estiver diferente do estado fornecido, continue com a tarefa 1.
4. **Se a cópia salva estiver faltando ou mostrar qualquer outra coisa, interrompa esta tentativa.** Não continue com as tarefas e não repare os arquivos digitando o conteúdo deles de novo. Siga a [limpeza do desafio](#limpeza-do-desafio): escreva o inventário, remova cada arquivo identificado do desafio pelo nome exato, com seu próprio comando `rm -i`, e remova os diretórios vazios com `rmdir`. Nunca use uma opção recursiva, um curinga nem uma reinicialização automática. Quando `ls -a .`, na raiz verificada do laboratório, não mostrar mais `challenge`, execute os blocos de preparação uma única vez e recomece o desafio a partir da tarefa 1.

#### Tarefas

1. **Prever e testar (O2, O5).** Para cada rótulo fornecido, preveja a saída, o status e a mudança em `./archive` e, então, execute o rascunho. Registre o comando, as mensagens, o status e `ls -a ./archive` depois de cada execução, e compare `./archive/ops-review.txt` com `./saved/ops-review.txt`. Para cada observação, indique a linha e o defeito que a causaram. Explique, em especial, por que o script imprimiu `archive-note.sh: done` e terminou com status `0` depois de uma cópia que falhou.
2. **Restaurar o estado fornecido (O5).** Anote todas as mudanças que o rascunho fez. Depois, devolva `./archive` ao estado fornecido usando técnicas do pré-requisito: remova somente o que o rascunho criou, pelo nome explícito, e restaure a entrada da equipe a partir de `./saved`. Prove com `cmp` e `ls -a` que o diretório de arquivamento corresponde ao estado fornecido.
3. **Justificar a recusa (O4).** A regra da equipe já determina o que o seu script faz quando a entrada arquivada existe: ele recusa e deixa a entrada inalterada. Sobrescrever silenciosamente viola a regra. Nas suas anotações, explique o que poderia ser perdido se uma entrada revisada fosse sobrescrita, use a regra da equipe para justificar a rejeição do pedido do colega e proponha uma alternativa que mantenha a entrada existente para o caso em que uma revisão mais nova precise ser arquivada.
4. **Corrigir (O2–O4).** Escreva o `archive-note-safe.sh` em `./challenge` com o seu editor. Contrato:
   - exatamente um argumento, um rótulo conferido com a regra de rótulo do laboratório guiado antes que qualquer coisa mude;
   - toda expansão entre aspas;
   - status `2` para chamada ou rótulo inválido, `1` para uma origem ausente, um destino existente ou qualquer passo que falhe, e `0` somente depois que `cmp` confirmar que a cópia arquivada é igual à origem;
   - mensagens no erro padrão;
   - uma verificação explícita depois de cada passo que altera algo, sem depender de `set -e`;
   - uma recusa explícita, com mensagem, quando o destino existe;
   - nenhum comando de remoção, nenhum caminho fora de `./challenge` e nenhum recurso exclusivo do Bash. Para conferir esse último ponto por conta própria, use somente as construções POSIX ensinadas neste módulo e no pré-requisito.
5. **Evidências (O3, O4).** Antes de executar o seu script, escreva uma tabela de testes com o status esperado e a mudança esperada no diretório de arquivamento para cada uma destas sete execuções, nesta ordem: nenhum argumento; `../release`; `release`; `'release notes'`; `missing`; `ops-review`; `release` de novo. Depois, execute-as a partir de `./challenge` e registre o status observado, a mensagem e `ls -a ./archive` depois de cada execução. Termine com o `cmp` de `./archive/ops-review.txt` contra `./saved/ops-review.txt` e de cada nova entrada arquivada contra a sua origem.
6. **Explicar o set -e (O4).** Diga qual comando do rascunho o `set -e` não protegeu, e por quê.

**Entregáveis:** a sua tabela de observações do rascunho, com o defeito por trás de cada observação, a evidência da restauração, a sua justificativa para recusar a sobrescrita e a alternativa que você propõe, o `archive-note-safe.sh`, a tabela de testes das sete execuções com os resultados esperados e observados, as comparações, a sua explicação sobre o `set -e` e o inventário e o resultado da limpeza. Associe-os a O2–O5. Mantenha as anotações fora do laboratório.

**Aceitação:**

- cada observação do rascunho é atribuída a um defeito, com evidência;
- o diretório de arquivamento foi restaurado ao estado fornecido, e isso foi verificado antes de o seu script ser executado;
- a recusa de sobrescrever é justificada pela regra da equipe, com o risco explicado e uma alternativa que mantém a entrada existente;
- as sete execuções correspondem às expectativas declaradas: `2`, `2`, `0`, `0`, `1`, `1`, `1`, sem que as execuções recusadas tenham criado nada;
- depois disso, `./archive/ops-review.txt` é idêntico byte a byte a `./saved/ops-review.txt`, e as três anotações estão inalteradas;
- nenhuma execução produziu status `0` sem um `cmp` bem-sucedido;
- o script usa somente construções ensinadas neste módulo e no pré-requisito e, portanto, nenhum recurso exclusivo do Bash; ele não contém nenhum comando de remoção nem caminho fora de `./challenge`;
- a limpeza é bem-sucedida sem tocar em arquivos não relacionados.

A falta de evidência para qualquer item significa **ainda não aprovado**. Renomear o script guiado não basta: o desafio exige diagnosticar um rascunho, copiar com verificação e justificar uma recusa.

**Dicas opcionais:** ordene as verificações de modo que toda recusa aconteça antes da primeira mudança. Pergunte-se o que acontece se o seu passo de cópia criar o destino e depois falhar. Use uma variável para o caminho de origem e outra para o caminho de destino e coloque as duas entre aspas em todo lugar. `cmp` informa o resultado por meio do seu status, assim como `test`.

**Próximo passo:** responda às [perguntas da avaliação](#perguntas) e revise os [critérios de conclusão](#critérios-de-conclusão) enquanto os arquivos ainda existem.

### Limpeza do desafio

Depois da revisão das evidências, volte à raiz verificada do laboratório e inspecione `./challenge`, `./challenge/notes`, `./challenge/archive` e `./challenge/saved` com `ls -a`. Primeiro escreva o seu **inventário**: cada arquivo que existe ali e se ele foi fornecido, criado pelo rascunho ou criado pelo seu script. Os arquivos esperados são os dois scripts, as três anotações, a cópia salva, `ops-review.txt` no diretório de arquivamento e as duas entradas que o seu script criou ali. Dê conta de qualquer arquivo a mais, como um backup do editor, pelo nome, antes de decidir o que fazer com ele. Depois de uma tentativa interrompida, alguns dos arquivos esperados nunca foram criados: remova somente o que o seu inventário mostra.

Depois, remova cada arquivo com seu próprio comando `rm -i`, colocando entre aspas os nomes com espaços, remova os três diretórios filhos vazios com `rmdir` e, em seguida, `./challenge`. Inspecione individualmente os arquivos inesperados; não apague a árvore inteira de uma vez. Termine com a [limpeza do laboratório guiado](#limpeza-após-a-avaliação). Quem for revisar o seu trabalho deve avaliar as evidências antes que estes artefatos sejam removidos.

## Avaliação de conhecimentos

### Perguntas

Responda a todas as nove perguntas antes de passar para as [orientações de resposta](#orientações-de-resposta). Cada resposta deve explicar o mecanismo e a próxima ação segura, não apenas citar um comando. Escreva as respostas nas suas anotações pessoais, fora do laboratório.

1. **Q1 — O1:** Compare `sh ./make-handoff.sh` com `./make-handoff.sh`. Do que cada um precisa, e por que `make-handoff.sh` sem `./` normalmente falha? O que os status `126` e `127` dizem a você, e por que eles não bastam sozinhos?
2. **Q2 — O2:** Na versão de um colega de equipe, o rótulo `release notes` produziu um erro de uso e, em outra versão, criou um diretório chamado `release`. Explique os dois resultados e os dois lugares em que as aspas são necessárias.
3. **Q3 — O2:** Um script define `TARGET=demo` e sai; o shell pai continua sem `TARGET`. Por quê? Como você passaria um valor a um filho para um único comando? Por que um script não herda o `set -C` do seu shell?
4. **Q4 — O3:** Por que o script confere toda a entrada antes de criar qualquer coisa? Por que as mensagens vão para o erro padrão? O que quem chama o script fica sabendo com o status `2` em comparação com o `1`, e por que um status `2` sozinho não prova que a validação foi executada?
5. **Q5 — O3:** Por que a regra de rótulo rejeita uma barra, um hífen no início e um ponto no início? O padrão `*/*` contém `*`: por que ele não consegue selecionar arquivos? Cite uma coisa que a regra não garante.
6. **Q6 — O4:** Distinga *seguro para reexecutar* de *idempotente*. Uma execução anterior que falhou deixou um diretório de entrega vazio: o que o `make-handoff.sh` faz, e o que uma pessoa deve fazer?
7. **Q7 — O4:** Um script começa com `set -e`, mas uma cópia que falhou termina com `done` e status `0`. Indique duas posições em que `set -e` não se aplica, um tipo de erro que ele nunca consegue detectar e a alternativa mais segura.
8. **Q8 — O1/O5:** Um script funciona com `sh ./name.sh`, mas `./name.sh` falha depois que um colega o salvou em outro sistema. Um shell diz “not found”, outro diz “bad interpreter”, e o arquivo claramente existe e é executável. O que você inspeciona, e o que espera encontrar?
9. **Q9 — O5:** Por que a limpeza remove os artefatos pelo nome, em vez de deixar um script apagar a própria saída? Por que o desafio pediu um inventário primeiro?

### Orientações de resposta

Compare suas explicações com estes pontos depois de responder. Um raciocínio correto equivalente é aceitável; citar um comando sem explicar seu efeito é insuficiente.

- **Q1:** `sh ./file` executa o interpretador `sh`, que lê o arquivo; só é preciso permissão de leitura. `./file` executa o próprio arquivo, o que exige o bit de execução e, nos sistemas comuns, usa a linha `#!` para escolher o interpretador. Um nome sem `/` é procurado no `PATH`, que não inclui o laboratório. O POSIX exige `127` para um comando que não é encontrado e `126` para um que é encontrado, mas não pode ser executado. Eles não bastam sozinhos: uma falha de interpretador pode produzir qualquer um dos dois valores, dependendo do shell; portanto, confira o nome, o modo e os bytes do arquivo.
- **Q2:** O erro de uso veio de um argumento sem aspas na chamada: o script recebeu dois argumentos e rejeitou a quantidade. O diretório `release` veio de um `$1` ou `$label` sem aspas dentro do script: a divisão em palavras transformou um argumento em duas palavras. Use aspas na chamada e em toda expansão dentro do script.
- **Q3:** O script rodou em um processo filho, que recebeu uma cópia do ambiente; as mudanças dele ficam naquele processo. `TARGET=demo command` define a variável para aquele único comando. As opções do shell valem por processo: um script inicia um novo shell e, por isso, precisa executar `set -C` por conta própria.
- **Q4:** Uma recusa antes de qualquer mudança não deixa nada para inspecionar nem reparar; uma falha depois da primeira mudança deixa um artefato parcial. O erro padrão mantém as mensagens separadas dos resultados; assim, quem chama o script pode descartar ou capturar a saída sem perder os erros. O status `2` significa que a própria chamada era inválida e precisa ser corrigida; `1` significa que uma solicitação válida foi recusada ou falhou, então a situação precisa ser inspecionada. O shell também pode sair com `2`, por exemplo em um erro de sintaxe; por isso, leia também a mensagem.
- **Q5:** Uma barra ou `..` poderia fazer o rótulo alcançar algo fora de `./handoffs`; um hífen no início poderia ser confundido com uma opção por um comando posterior; um ponto no início cria nomes ocultos e cobre `.` e `..`. Em `case`, os padrões apenas comparam texto; a expansão de nomes de caminho é um passo separado, que acontece com palavras sem aspas em comandos. A regra não garante o diretório de trabalho, caracteres imprimíveis, limites de tamanho, unicidade quanto a maiúsculas e minúsculas nem que `./handoffs` seja um diretório de verdade.
- **Q6:** Seguro para reexecutar significa que uma execução repetida não causa estrago; idempotente significa que uma execução repetida chega ao mesmo estado e informa sucesso. O `make-handoff.sh` recusa o artefato parcial com status `1` e não o repara. Uma pessoa inspeciona o diretório, decide se ele é inofensivo e o remove ou o completa de forma deliberada.
- **Q7:** `set -e` não se aplica à condição de um `if`, aos comandos não finais de listas `&&` ou `||` nem a um comando negado com `!`, e uma substituição de comando que falha em um `export` fica mascarada, porque o status daquela linha é o status do `export`. Ele não consegue detectar um comando que tem sucesso fazendo a coisa errada. Verifique cada passo explicitamente com `if`, saia com um status que tenha significado e verifique o resultado, por exemplo com `cmp`.
- **Q8:** Inspecione a primeira linha com `od -c`. Espere `\r` antes de `\n`: os finais de linha do Windows fazem o nome do interpretador ser `/bin/sh` mais um retorno de carro, o que não existe. A mensagem e o status variam entre shells; portanto, a evidência são os bytes. Salve o arquivo com finais de linha LF e confira de novo.
- **Q9:** Nomes explícitos tornam cada alvo destrutivo visível e passível de revisão; um script que apaga a própria saída pode apagar a coisa errada quando a entrada ou a localização dele está errada, e uma remoção não pode ser desfeita. Um inventário mostra que você conhece todos os efeitos que um script teve antes que qualquer coisa seja removida.

Volte às [perguntas](#perguntas) para tentar de novo uma explicação ou continue para os [critérios de conclusão](#critérios-de-conclusão).

## Critérios de conclusão

A conclusão é **autoavaliada**, ou pode ser revisada por um colega com base nos mesmos critérios. Não é uma certificação nem uma competência profissional verificada de forma independente. Ler a página ou reproduzir comandos sem explicar os resultados não conta como conclusão.

| Objetivo | Prática | Avaliação | Evidência necessária | Critério de aprovação |
| --- | --- | --- | --- | --- |
| O1 — Executar | Passos 4 e 5 do laboratório | Q1, Q8 | Status das execuções explícita, direta e só pelo nome; modo antes e depois de `chmod u+x`; `od -c` do seu primeiro script e do arquivo CR LF fornecido; as duas observações de execução do arquivo CR LF; em um sistema de arquivos que proíbe execução, o status `126` registrado que permanece depois de `chmod u+x` e as execuções com `sh ./...` | Cada resultado é atribuído corretamente à busca, à permissão ou ao interpretador; quem aprende explica por que a falha do CR LF é identificada pelos bytes, e não pela mensagem; em um sistema de arquivos que proíbe execução, quem aprende explica a restrição conforme descrito abaixo desta tabela |
| O2 — Parametrizar | Passos 3 e 6 do laboratório | Tarefas 1 e 4 do desafio; Q2, Q3 | Saída do filho antes e depois do `export`; resultado da atribuição para um único comando; pai inalterado depois da mudança feita pelo filho; resultados da sonda de noclobber; saída dos argumentos com aspas, sem aspas e com `'*'` | A herança, o isolamento do pai e a não herança das opções são mostrados e explicados; rótulos com espaços continuam sendo um único argumento no script de quem aprende; a expansão de nomes de caminho é explicada |
| O3 — Validar e informar | Passos 7 e 8 do laboratório | Tarefas 4 e 5 do desafio; Q4, Q5 | Seis recusas com status `2` e `./handoffs` inalterado; a mensagem visível com a saída padrão descartada; as execuções do desafio sem argumento e com `../release` | Toda entrada inválida é recusada antes de qualquer mudança; os status correspondem ao contrato; as mensagens estão no erro padrão |
| O4 — Proteger e reexecutar | Passos 9 e 10 do laboratório | Tarefas 3 a 6 do desafio; Q6, Q7 | Nova execução recusada com status `1` e `cmp` com status `0`; artefato parcial recusado (o diretório `interrupted` vazio); a demonstração do `set -e` e o status `1` da verificação explícita; a justificativa para recusar a sobrescrita; a tabela das sete execuções; os resultados finais do `cmp` | Nenhum conteúdo revisado é perdido nem alterado; status `0` somente depois de um `cmp` bem-sucedido; as recusas não alteram nada; os limites do `set -e` são declarados corretamente |
| O5 — Diagnosticar e limpar | Passos 5 e 10 do laboratório; limpeza guiada e do desafio | Tarefas 1 e 2 do desafio e a limpeza; Q8, Q9 | Cada observação do rascunho ligada a um defeito; a lista das mudanças do rascunho e a evidência da restauração; o inventário do desafio; as listagens finais e a remoção do laboratório | Cada defeito é ligado a uma evidência; somente artefatos do laboratório são removidos, cada um pelo nome explícito; nenhuma remoção recursiva, forçada ou com curinga; o diretório do laboratório está ausente |

**Aprovação:** todas as linhas são aprovadas e toda resposta da avaliação contém o raciocínio da orientação ou uma explicação correta equivalente. Não há pontuação compensatória: uma sobrescrita silenciosa, um status `0` sem verificação ou uma verificação de segurança que falhou não podem ser compensados por outros sucessos. **Ainda não aprovado:** qualquer linha sem evidência, qualquer anotação fornecida ou entrada arquivada da equipe que termine alterada, ou qualquer operação que toque em arquivos fora do laboratório. Se você não conseguir executar uma verificação no seu ambiente, registre-a como não verificada e deixe a conclusão pendente. A única exceção é a execução direta em um sistema de arquivos que a proíbe, tratada a seguir.

**Se o seu sistema de arquivos proíbe execução (`noexec`).** O O1 ainda pode ser aprovado sem uma execução direta bem-sucedida. Suas evidências devem mostrar quatro coisas: a falha registrada da execução direta, com status `126`, que permaneceu depois que `ls -l` mostrou o `x` do proprietário; a sua explicação de que a restrição vem da forma como o sistema de arquivos é montado, não do modo do arquivo; a execução `sh ./bin/hello.sh`, que demonstra o caminho do interpretador explícito; e, até onde as suas evidências permitirem, como este caso difere da falta da permissão de execução, em que o modo não mostra `x` e a falha desaparece depois de `chmod u+x`. Registre que uma execução direta bem-sucedida e a falha de interpretador do passo 5 não foram observadas no seu ambiente. Não altere opções de montagem para obtê-las.

Revise O1–O4 e suas explicações antes de apagar os artefatos. Depois, execute a [limpeza do desafio](#limpeza-do-desafio) e a [limpeza do laboratório guiado](#limpeza-após-a-avaliação) e use os resultados para concluir o O5. Não marque o módulo como concluído enquanto a limpeza estiver pendente.

Para corrigir uma reprovação, explique o ponto de verificação que falhou e, então, [retome](#retomar-uma-sessão-interrompida) o seu espaço de trabalho conhecido ou faça a limpeza e comece do zero a partir do [passo 1](#1-inicie-um-shell-de-laboratório-isolado). Corrija um script no seu editor e execute de novo somente as verificações afetadas; registre a evidência de que o ponto de verificação que falhou agora passa.

## Próximos passos

Se caminhos, aspas ou status de saída ainda parecerem incertos, revisite [Operações Seguras com Arquivos no Terminal](terminal-file-operations.md). [Acesso Local e Segredos de Teste](local-access-and-secrets.md) e [Gerenciamento de Mudanças Locais com Git](git-change-management.md) estão disponíveis e também exigem apenas aquele módulo; nenhum deles depende deste, e este não depende deles. A [trilha de aprendizagem de Fundamentos](../../../learning-paths/foundations.md) (em inglês) mostra todos os módulos atuais e uma ordem sugerida.

[Local Processes and Logs](../../../modules/process-and-log-inspection.md) (em inglês) está disponível e foi executado em Linux e, por um script, em um único Mac; leia primeiro a situação da verificação dele. Ele fornece pequenos programas sintéticos escritos como scripts de shell, e este módulo ajuda você a lê-los; ele exige apenas [Operações Seguras com Arquivos no Terminal](terminal-file-operations.md). Laços, funções, `trap`, análise de opções com `getopts`, leitura de entrada com `read`, pipelines e agendamento são tópicos posteriores de scripting que também estão planejados, ainda sem links.

Para praticar mais, estenda o `make-handoff.sh`, em um laboratório novo, com mais uma regra de validação e acrescente o caso de falha dela à sua tabela de testes antes de escrever o código. Para melhorar este módulo, use o [guia de autoria do currículo](../../../curriculum-authoring-guide.md) (em inglês).
