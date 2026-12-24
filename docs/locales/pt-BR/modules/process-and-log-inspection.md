# Processos Locais e Logs

## Visão geral

**Competência:** `process-and-log-inspection` · **Nível:** Fundamentos · **Revisão da avaliação:** 1

Um pequeno programa está em execução no seu computador e escreve logs. Alguém diz que ele está “travado” ou “fazendo a coisa errada” e pede que você o encerre. Neste módulo, você aprende a responder a esse pedido com evidências, e não com um palpite: descobrir qual processo pertence ao programa, ler o que os logs dele dizem sobre a execução atual, decidir se alguma intervenção se justifica, agir somente sobre um processo que você confirmou e conferir o que de fato aconteceu.

A sequência de raciocínio é a mesma em todos os exercícios: **Observar → Identificar → Coletar evidências → Diagnosticar → Escolher uma ação → Verificar.** Siga **Aprender → Praticar → Construir → Validar**: leia os conceitos, percorra um laboratório guiado com um programa worker fornecido, investigue um programa diferente no desafio e depois compare suas evidências com cada critério de conclusão. Você é avaliado pelo seu raciocínio e pelas suas evidências, não por lembrar nomes de comandos.

**Situação da verificação:** o texto e as fontes indicadas foram revisados em 2026-12-09. Em **Linux**, em um único ambiente de referência descartável e documentado (Ubuntu 24.04 em uma única arquitetura de processador, `dash` 0.5.12 como `/bin/sh`, Bash 5.2 para comparação, `ps` do procps-ng 4.0.4), o laboratório guiado foi executado na ordem documentada, o desafio foi resolvido com uma solução de referência, e não por uma pessoa que estivesse aprendendo, e as verificações planejadas de falha, de sinais, de recuperação e de limpeza foram executadas entre 2026-12-10 e 2026-12-12. Os comandos foram enviados por um script, por meio de um pseudoterminal de 400 colunas de largura, não digitados por uma pessoa, e o laboratório guiado foi executado com o `dash` como shell do laboratório; o Bash foi usado apenas em variantes suplementares. Dois defeitos na solução de referência do desafio e um no auxiliar de ciclo de vida `check-run.sh` foram encontrados, corrigidos e verificados de novo; o texto do módulo foi corrigido nos pontos em que os resultados diferiam dele. Em seguida, houve uma revisão técnica independente. A revisão que você está lendo foi editada depois dessas execuções, apenas na redação: seus blocos de comandos e seus programas fornecidos são idênticos, byte a byte e na mesma ordem, aos da última revisão que foi executada, e a revisão atual como um todo não foi executada novamente do início ao fim. Em 2026-12-21, um script também executou o laboratório guiado, o desafio com a mesma solução de referência e cenários negativos e de recuperação em um único Mac (macOS 27.2.1, Apple silicon, `/bin/sh` fornecido pelo `bash` 3.2, o `ps` que acompanha o macOS), em um diretório pessoal descartável; todas as verificações passaram. Ali, a linha do worker na saída do `ps` foi impressa inteira em terminais de 80 e de 60 colunas de largura; portanto, um comando encurtado não foi observado no laboratório. **Não validados:** outras versões do macOS e um diretório pessoal real no macOS, WSL, outros ambientes Linux, um comando que o `ps` encurta em um terminal estreito, o fechamento real de um terminal, a reutilização real de um ID de processo, as perguntas de conhecimento e a autoavaliação, e o trabalho, a compreensão ou o tempo de conclusão de quem aprende; ninguém que esteja aprendendo percorreu este módulo ainda. O [relatório de validação em Linux](../../../validation/process-and-log-inspection-linux-l1-closure.md) e o [relatório de validação em macOS](../../../validation/process-and-log-inspection-macos-validation.md) (ambos em inglês) registram as evidências e suas limitações. As saídas abaixo são resultados esperados, não transcrições registradas. Onde se sabe que os shells ou os sistemas diferem, o módulo avisa. Se o seu sistema for diferente, investigue antes de supor um erro e pare se uma verificação de segurança não se comportar como descrito. A tradução em português não teve uma validação de execução própria; essas evidências se referem ao módulo em inglês.

## Por que isso importa

O trabalho de operações muitas vezes começa com uma frase como “o job travou, é só matar”. Agir diretamente com base nessa frase pode piorar a situação. O processo que você encerra pode ser outro, que por acaso tem um nome parecido ou um número que alguém copiou de uma anotação antiga. O job pode estar funcionando corretamente e apenas esperando por alguma coisa. Encerrá-lo pode jogar fora um trabalho que estava quase pronto.

Por isso, quem opera serviços, pipelines e automação separa três perguntas: *qual é o processo*, *o que ele está fazendo agora* e *que ação as evidências justificam*. Os logs respondem a parte da segunda pergunta, mas só se você souber distinguir os registros da execução atual dos mais antigos. Um processo que existe não está necessariamente fazendo trabalho útil, e um pedido para encerrar um processo não é prova de que ele foi encerrado.

Este módulo pratica esses hábitos no seu próprio computador, com pequenos programas sintéticos. Tópicos posteriores, como serviços de rede locais, serviços do sistema e contêineres, dependem dos mesmos hábitos em escala maior.

## Pré-requisitos

**Competência obrigatória:** [Operações Seguras com Arquivos no Terminal](terminal-file-operations.md). Você deve ser capaz de identificar sua localização com `pwd -P`, colocar um caminho entre aspas, criar texto com `printf` e redirecionamento, explicar o que `set -C` (noclobber) recusa, ler um status de saída com `$?`, comparar arquivos com `cmp` e remover arquivos do laboratório pelo nome explícito com `rm -i` e `rmdir`.

**Recomendada, não obrigatória:** [Automação Segura com Scripts de Shell](shell-script-automation.md). Os programas deste laboratório são fornecidos como scripts de shell. Aquele módulo ajuda você a lê-los, mas nada aqui avalia se você sabe escrevê-los. Tudo o que você precisa para interpretar o comportamento deles é explicado abaixo.

Ambiente necessário:

- Um computador local com Linux ou macOS, com `/bin/sh` e os utilitários `env`, `pwd`, `ls`, `mkdir`, `cat`, `printf`, `head`, `tail`, `sleep`, `ps`, `kill`, `cmp`, `cp`, `mv`, `rm`, `rmdir`, `test` e `sh`. `cd`, `umask`, `set`, `unset`, `wait` e `exit` são comandos internos (built-ins) do shell. `grep` é usado apenas em passos opcionais. O passo 2 confere se o `ps` está disponível antes que qualquer passo dependa dele.
- Uma conta de usuário comum e um diretório local, pessoal e gravável, no qual criar o laboratório, como no [passo a passo do diretório inicial](terminal-file-operations.md#encontre-um-diretório-inicial) do pré-requisito. Evite diretórios compartilhados, sincronizados, de produção ou de repositórios.

Não é necessário ter acesso de administrador, acesso à rede, conta de nuvem, Docker, instalação de pacotes nem serviço pago. Nunca acrescente `sudo` a um comando deste módulo. Os programas fornecidos terminam sozinhos depois de um tempo limitado; por isso, nenhum passo depende da sua velocidade de digitação. Quando uma execução termina antes de você agir, o módulo indica um caminho para continuar.

As mensagens impressas pelo shell e pelos utilitários dependem da implementação, da versão dela e da configuração de idioma do seu sistema; por isso, uma mensagem citada aqui pode ter outra redação no seu sistema. O formato da saída do `ps`, como a largura das colunas e as letras exatas de estado, também difere entre sistemas. Identifique os resultados pelos status de saída, pelas linhas que os programas fornecidos escrevem e pelo estado dos seus arquivos. Os programas e os auxiliares fornecidos imprimem seu próprio texto fixo, em inglês, em qualquer sistema.

Execute os blocos em ordem e inspecione cada resultado. Não cole a lição inteira como se fosse um script: alguns comandos falham de propósito e os pedidos de confirmação de exclusão precisam da sua resposta. Três situações podem parecer iguais, mas significam coisas diferentes:

- **Uma falha esperada** faz parte do exercício. O módulo a anuncia com antecedência, sob um rótulo como **Falha intencional esperada** ou em um ponto de verificação. Compare o seu resultado com a descrição e continue.
- **Uma linha `STOP` impressa**, ou um veredito de um auxiliar que, segundo o passo, exige parar, vem de uma verificação de segurança do laboratório que não passou. O bloco já pulou as ações que faltavam.
- **Uma instrução de parar** no texto vale quando o seu resultado não corresponde à descrição, quando aparece uma linha `STOP` ou quando você vê um caminho, um arquivo ou um processo que não reconhece.

Nos dois últimos casos, parar significa: não executar mais nenhum comando do módulo, não repetir o bloco, não enviar nenhum sinal e não apagar nem sobrescrever nada para fazer um passo dar certo. Inspecione com comandos que apenas leem, como `pwd -P`, `ls -a`, `cat` e os auxiliares somente de leitura deste laboratório, e continue somente a partir de um estado que você consiga explicar. Se não conseguir explicar o estado, use [retomar uma sessão interrompida](#retomar-uma-sessão-interrompida) e busque ajuda antes de qualquer limpeza. O guia [Comece aqui](../../../start-here.pt-BR.md#como-inserir-um-bloco-de-código) explica como inserir blocos de código, e [O que significa STOP](../../../start-here.pt-BR.md#o-que-significa-stop) explica, para o curso inteiro, as falhas esperadas, as linhas `STOP`, como parar e como pedir ajuda. As instruções deste módulo valem além dessas, nos pontos em que aparecem.

Mais dois termos têm significado fixo neste módulo. Um programa **termina**, ou **é encerrado**, quando o processo dele chega ao fim; uma solicitação `TERM` pede que ele termine. Um programa **suspenso** foi pausado, por exemplo com Ctrl+Z, e continua existindo; o `ps` o mostra como parado (stopped, estado `T`). Os programas e os auxiliares fornecidos imprimem seu próprio texto fixo, em inglês, no qual *stopped* significa *encerrado*: `stopped on request` significa que o programa terminou depois de uma solicitação `TERM`, e `stopped abruptly` significa que ele pode ter terminado sem escrever sua linha final.

**Como buscar ajuda.** Vários passos orientam você a *buscar ajuda*. Se você estuda por conta própria, isso significa: mantenha o laboratório e todos os arquivos dele exatamente como estão, não envie nenhum sinal, não inicie nenhuma execução nova, não apague nada e peça ajuda a um instrutor, a um mentor ou a um colega experiente, mostrando a saída do auxiliar que você viu. Para relatar um problema neste próprio módulo, você pode usar o canal público de feedback do projeto, descrito em [How to give feedback](../../../../README.md#how-to-give-feedback) (em inglês); ele não é um suporte em tempo real, não há garantia de resposta e você não deve publicar ali caminhos privados nem outros dados pessoais. Enquanto espera, use apenas os auxiliares somente de leitura para observar e mantenha o shell do laboratório aberto, se ainda o tiver. Os programas fornecidos terminam sozinhos dentro de um tempo nominal conhecido: cerca de dois minutos para o worker e cerca de cinco minutos de espera, mais um curto tempo de processamento, para o programa do desafio. Esse limite pertence somente a estes programas do laboratório e não torna seguro deixar qualquer outro programa em execução sem acompanhamento.

## Objetivos de aprendizagem

Ao final, você será capaz de:

- **O1 — Iniciar e identificar:** iniciar um programa fornecido em segundo plano, com a saída padrão e o erro padrão dele em um novo par de arquivos de log daquela execução, registrar imediatamente o ID do processo e confirmar, com várias evidências, que um ID de processo ainda pertence àquela execução. Explicar por que um ID de processo sozinho, um PID registrado em um arquivo ou em um log, uma linha de comando que corresponde à esperada ou um `kill -s 0` bem-sucedido não provam qual programa um processo é nem a quem ele pertence.
- **O2 — Inspecionar um processo:** usar o `ps` para observar se existe um processo com determinado ID, qual é o pai dele, há quanto tempo ele está em execução e qual é o comando dele. Explicar o que um estado de processo pode e não pode mostrar e distinguir um processo que existe de um processo que está fazendo trabalho útil.
- **O3 — Ler logs como evidência:** separar a saída padrão do erro padrão, ler os registros recentes com `tail`, distinguir os registros da execução atual dos registros históricos e classificar cada afirmação como observação, conclusão ou suposição. Rejeitar, com evidências, um diagnóstico plausível, mas incorreto.
- **O4 — Intervir de forma proporcional e verificar:** escolher entre não fazer nada, corrigir a situação de outra maneira e solicitar o encerramento. Enviar `TERM` somente depois que o alvo for confirmado a partir do shell que o iniciou e tratar a solicitação do sinal, o relato do programa de que a tratou e o fim observado do processo como três fatos separados. Verificar o resultado com um número limitado de verificações e explicar por que este módulo nunca usa `KILL`.
- **O5 — Recuperar e limpar:** recuperar-se, sem enviar nenhum sinal, de uma execução que terminou sozinha, de um shell perdido e de um registro de PID desatualizado ou histórico; recusar-se a agir quando as evidências são incertas; estabelecer que nenhuma carga de trabalho do laboratório continua ativa antes de remover qualquer coisa; e remover apenas artefatos identificados do laboratório, pelo nome explícito.

## Conceitos fundamentais

### Um processo é um programa em execução

Um **programa** é um arquivo. Um **processo** é uma instância em execução de um programa. Quando você digita um comando, o shell inicia pelo menos um processo para executá-lo; quando esse processo conclui o trabalho, ele termina e devolve um **status de saída** (exit status) ao processo que o iniciou.

Todo processo tem um **ID de processo (PID)**, um número inteiro positivo que o sistema operacional atribui enquanto o processo existe. Todo processo, exceto o primeiro de todos, também tem um **pai** (parent): o processo que o iniciou. O ID do pai é o **PPID**. Um processo pode iniciar seus próprios processos **filhos** (child processes); por exemplo, um script que executa `sleep 1` inicia um processo filho para o `sleep`.

Dois fatos sobre os PIDs importam para a segurança:

- Um PID identifica um processo somente **enquanto esse processo existe**. Depois que um processo termina e o pai dele recolhe o status de saída, o sistema operacional pode, mais tarde, dar o mesmo número a um processo completamente diferente. Isso se chama **reutilização de PID** (PID reuse). Os sistemas diferem na rapidez com que reutilizam os números, mas nenhum garante que um número ainda signifique o que significava antes.
- Encerrar um pai **não** encerra automaticamente os filhos dele. Um filho cujo pai terminou continua em execução e é adotado por outro processo do sistema. Qual processo o adota depende do sistema.

### Primeiro plano e segundo plano

Um comando executado em **primeiro plano** (foreground) mantém o shell ocupado: você não vê um novo prompt até que ele termine. Acrescentar `&` ao fim de um comando o executa em **segundo plano** (background): o shell o inicia e mostra imediatamente um novo prompt, enquanto o programa continua em execução.

O shell registra o PID do comando iniciado mais recentemente em segundo plano no parâmetro especial `$!`. Outro parâmetro especial, `$$`, guarda o PID do próprio shell. Copie `$!` para uma variável **no mesmo bloco** que inicia o comando, antes de iniciar qualquer outra coisa em segundo plano, porque o próximo comando em segundo plano substitui esse valor.

Iniciar um comando e concluir o trabalho dele são **eventos diferentes**. Quando o `&` devolve um prompt e `$!` contém um número, o shell apenas iniciou o comando. O programa pode já ter se recusado a executar, falhado ou terminado. Você descobre o que aconteceu pelos logs e pelo processo dele, não pelo prompt. Quando um comando em segundo plano termina, muitos shells interativos imprimem um aviso curto, como `Done` ou `Exit 2`, antes de um prompt posterior. A redação varia entre shells, e você não precisa dela: os logs e os auxiliares deste laboratório são a evidência.

Não pressione **Ctrl+Z** neste laboratório. Em muitos shells, isso suspende o programa em primeiro plano em vez de encerrá-lo, e um programa suspenso não avança até ser retomado. Se acontecer mesmo assim, digite `fg` para retomar o programa em primeiro plano e deixe-o terminar.

### Saída padrão e erro padrão

Todo processo começa com três fluxos padrão: a **entrada padrão** (standard input), a **saída padrão** (standard output, stdout) e o **erro padrão** (standard error, stderr). Por convenção, um programa escreve seus resultados normais na saída padrão e suas mensagens sobre problemas no erro padrão. Em um terminal, os dois aparecem na tela, misturados.

O redirecionamento os envia para arquivos diferentes:

- `> file` (o mesmo que `1> file`) envia a saída padrão para `file`.
- `2> file` envia o erro padrão para `file`.

O shell abre esses arquivos **antes** de o programa começar, um de cada vez, da esquerda para a direita. Se um redirecionamento falha, por exemplo porque `set -C` se recusa a substituir um arquivo existente, o shell simplesmente não executa o comando. Se o primeiro redirecionamento teve sucesso e um posterior falhou, o primeiro arquivo pode já existir, vazio: um **artefato parcial**. Ele é evidência de um início que falhou, não de uma execução.

Neste laboratório, cada execução recebe seu **próprio par** de arquivos de log, nomeados de acordo com um rótulo de execução: `./logs/run-1.out` e `./logs/run-1.err`. Com `set -C` ativo, o shell se recusa a sobrescrever um log existente; assim, a evidência de uma execução anterior não se perde por acidente.

O erro padrão é um canal, não um veredito. Um programa pode escrever avisos ou registros rejeitados no erro padrão e ainda assim concluir seu trabalho conforme projetado. Um programa também pode falhar em silêncio, com o erro padrão vazio. Julgue uma execução pelo status de saída, pela linha final e pelo efeito dela, não pelo fato de o erro padrão estar vazio ou não.

### Logs registram história

Um arquivo de log é um registro do que um programa escreveu **no passado**. Ele não consegue dizer diretamente se o processo continua em execução agora. Mantenha separados três tipos de evidência:

- **Os registros históricos** vêm de execuções anteriores: o arquivo de ontem, outro rótulo de execução ou linhas copiadas de outro lugar. Eles podem explicar o que aconteceu naquela ocasião. Não dizem nada sobre a execução atual, e um PID escrito neles se refere a um processo que talvez não exista mais.
- **Os registros da execução atual** são as linhas dos arquivos de log da execução que você iniciou, com o rótulo dessa execução. Os programas fornecidos escrevem primeiro uma **linha de inicialização**, que contém o rótulo de execução e o PID deles, e uma **linha final**, que contém `end:`, quando terminam de forma ordenada. A linha final é o último registro do log de saída padrão da execução; este módulo sempre a chama de linha final.
- **As observações atuais do processo** vêm de perguntar ao sistema agora, com o `ps`.

A falta da linha final **não** prova que um processo continua em execução: ele pode ter terminado de forma abrupta, ou o log pode estar incompleto. A presença da linha final **não** prova que o processo e os filhos dele já desapareceram: o programa a escreve logo antes de sair. Você combina os registros do log com as observações do processo e, quando eles discordam ou faltam, você para e investiga.

`head -n 1 FILE` imprime a primeira linha de um arquivo, e `tail -n 3 FILE` imprime as três últimas. Nenhum dos dois espera por novas linhas. Evite `tail -f` neste laboratório: ele fica esperando novas linhas e nunca termina sozinho.

### Como inspecionar um processo com ps

O `ps` informa sobre os processos no momento em que é executado. Este módulo usa somente opções definidas pelo POSIX, o padrão que os shells e os utilitários do Linux e do macOS seguem em grande parte. A forma geral, mostrada aqui apenas para explicar as partes dela, é:

```text
ps -o pid,ppid,user,etime,args -p PID
```

Isso pede um único processo, `-p PID`, e cinco colunas escolhidas com `-o`: o PID dele, o PID do pai, o proprietário, o tempo decorrido desde que ele começou e o comando com seus argumentos. Escrever o nome de uma coluna seguido de `=`, como em `ps -o args= -p PID`, remove a linha de cabeçalho, o que é útil quando um auxiliar compara a saída com um texto esperado. Não execute essa forma com um número que você escolheu ou copiou: no laboratório, `PID` é sempre um valor que o seu próprio shell do laboratório registrou, e os blocos do laboratório o conferem antes de usá-lo.

Leia **as duas coisas**: a saída e o status de saída. O POSIX não especifica o status de saída do `ps` quando nenhum processo corresponde; nos sistemas comuns ele é diferente de zero, e o mesmo status diferente de zero também aparece quando o próprio `ps` falha. Portanto, um status diferente de zero sem nenhuma linha de processo não prova, sozinho, que o processo desapareceu. Os auxiliares deste laboratório primeiro conferem se o `ps` consegue ver um processo que certamente existe, o próprio auxiliar, antes de tratar “nenhuma linha” como algo que tem significado.

Muitos sistemas também conseguem mostrar um **estado do processo**, por exemplo com `ps -o pid,stat -p PID`. `stat` não é uma coluna do POSIX; ela existe no Linux e no macOS, e as letras que ela mostra dependem da implementação. As mais comuns são `S` (dormindo, à espera de algo como um temporizador ou uma entrada), `R` (em execução ou pronto para executar), `T` (parado, o que neste laboratório significa suspenso, por exemplo com Ctrl+Z) e `Z` (um **zumbi**, ou zombie, também mostrado como `<defunct>`). Um estado diz o que o processo está fazendo naquele instante, não se ele é útil:

- Um processo que dorme a maior parte do tempo, como os programas deste laboratório, normalmente mostra `S`. Isso não é estar “travado”.
- `R` não significa saudável nem produtivo; um processo pode ficar em execução o tempo todo sem fazer nada de útil.
- Um zumbi **já terminou**: não executa código e não faz trabalho nenhum. Ele permanece na tabela de processos até que o pai recolha o status de saída dele; por isso, o `ps` ainda pode mostrar o PID. Nunca descreva um zumbi como uma carga de trabalho em execução.

### O que um registro de PID prova e o que não prova

Evidências diferentes estabelecem coisas diferentes. Nenhuma delas, sozinha, prova que um processo é o programa que você pensa que é, e nenhuma prova a quem ele “pertence” em um sentido mais amplo.

| Evidência | O que ela sustenta | O que ela não estabelece |
| --- | --- | --- |
| Um número em `$!`, salvo logo depois do `&` neste shell | Qual processo este shell iniciou naquele momento | Que o processo ainda existe, ou que o número não foi reutilizado depois que o processo terminou |
| O PID do pai é igual ao `$$` deste shell | Que o processo foi iniciado por este shell | Que é a execução que você tem em mente, se este shell iniciou mais de uma |
| Um PID na linha de inicialização de um log da execução atual | Qual PID o programa informou para si mesmo quando começou | Que esse PID ainda pertence a esse programa agora |
| Um PID escrito em um arquivo antigo ou em um log histórico | Apenas o que alguém registrou naquela ocasião | Qualquer coisa sobre qualquer processo que exista agora |
| O `ps` mostra o comando e os argumentos esperados | Que algum processo com esse PID executa, neste momento, um comando com esse texto | Que é o seu processo: outra execução, outro laboratório ou outro programa pode mostrar o mesmo texto |
| `kill -s 0 PID` (muitas vezes escrito `kill -0 PID`) tem sucesso | Que existe um processo com esse número e que você tem permissão para lhe enviar sinais | A identidade dele, a saúde dele, se ele faz trabalho útil ou se foi você que o iniciou |

Neste laboratório, o auxiliar de confirmação fornecido combina os três primeiros tipos de evidência com uma observação do `ps` antes de permitir um sinal. Mesmo assim, restam dois limites, e o módulo os declara abertamente:

- **A verificação e o sinal são ações separadas.** Entre o momento em que o auxiliar olha e o momento em que o `kill` é executado, o processo poderia terminar e o número dele poderia, em princípio, ser reutilizado. Manter as duas ações em um único bloco torna essa janela muito curta. Não a fecha.
- **Esta abordagem trata de erros acidentais em um laboratório controlado:** um número digitado errado, uma anotação desatualizada, um shell perdido, uma execução que já terminou. Ela não é proteção contra um atacante deliberado nem contra outros programas que disputem a reutilização de IDs de processo. Os sistemas de produção usam mecanismos mais fortes, que estão fora do nível Fundamentos.

Por causa desses limites, o laboratório segue uma regra rígida: **você só pode solicitar o encerramento a partir do shell que iniciou o processo, para o PID que esse shell registrou, depois que o auxiliar o confirmar.** Este módulo chama esse shell de **shell de laboratório original** da execução. Um PID lido de um arquivo ou de um log nunca basta. Se o shell de laboratório original não existe mais, a recuperação se limita à observação.

### Como solicitar o encerramento com sinais

Um **sinal** (signal) é uma notificação curta que o sistema operacional entrega a um processo. O `kill` envia um sinal. Apesar do nome, o `kill` é uma solicitação: o que acontece em seguida depende do sinal e do programa que o recebe.

- **`TERM`** pede a um programa que termine. O programa pode tratá-lo, por exemplo concluindo o passo atual e escrevendo sua linha final; se ele não o trata, o sistema encerra o processo. Este módulo usa somente `kill -s TERM PID`.
- **`HUP`** é enviado quando um terminal é fechado, em algumas situações. Se um programa em segundo plano o recebe quando você fecha um terminal depende do shell e do sistema; não conte com nenhum dos dois resultados.
- **`INT`** é enviado ao programa em primeiro plano quando você pressiona Ctrl+C. Um comando em segundo plano não o recebe por causa do Ctrl+C. Em um shell sem controle de jobs (job control), os comandos em segundo plano começam com o `INT` ignorado.
- **`KILL`** não pode ser tratado nem ignorado: o sistema encerra o processo imediatamente. O programa não tem nenhuma chance de concluir o passo atual, escrever sua linha final ou esperar pelos filhos. Este módulo explica o `KILL`, mas nunca pede que você o envie. Quando uma solicitação `TERM` não leva a um fim observado dentro do tempo esperado, a ação segura aqui é parar e buscar ajuda, não escalar para um sinal mais forte.

Três fatos se seguem a uma solicitação `TERM`, e eles são separados:

1. **A solicitação foi aceita.** O `kill` devolveu o status `0`. Isso significa que a solicitação do sinal teve sucesso: o sistema encontrou um processo com aquele número e aceitou o sinal para ele. Sozinho, isso não mostra que o programa tratou o sinal, que o processo terminou nem que ele liberou o que estava usando; os dois fatos seguintes são estabelecidos separadamente.
2. **O programa informou que a tratou.** Os programas fornecidos escrevem uma linha final como `end: stopped on request (TERM)`. Esse é o relato do próprio programa.
3. **O fim foi observado.** Uma observação posterior do `ps`, feita por um `ps` que funciona, não mostra mais o programa em execução naquele PID.

Se o `kill` devolver um status diferente de zero, a solicitação falhou: por exemplo, o processo já tinha terminado, ou você não tem permissão para lhe enviar sinais. Não repita a solicitação nem tente outro sinal; passe a observar.

Os programas fornecidos **tratam** `TERM`, `HUP` e `INT` com um pequeno trecho de código de shell chamado trap. O shell adia um trap até que o comando pelo qual está esperando no momento tenha terminado. Os programas esperam com `sleep 1` (o programa do desafio, com `sleep 3`); assim, depois de uma solicitação `TERM`, o filho `sleep` conclui a pausa dele e só então o programa escreve sua linha final e sai com status `5`. Por isso, um fim ordenado depois de uma solicitação `TERM` leva até cerca de um segundo (três no desafio), mais algum atraso causado por um sistema ocupado, e não deixa nenhum filho para trás. O status `5` é um valor que esses programas escolhem de propósito para “stopped on request” (encerrado a pedido). Não é uma regra geral. Quando um processo é encerrado por um sinal que ele **não** tratou, o shell que espera por ele informa, em vez disso, um status maior que 128; o valor exato depende do shell e do sinal.

### Recursos do shell usados neste módulo

Os blocos deste módulo usam alguns recursos do shell além dos do pré-requisito. Você precisa entender o que cada bloco verifica e o que o resultado dele significa; escrever essas construções não é avaliado.

- **Variáveis.** `wl_pid=$!` guarda um valor na variável `wl_pid`, sem espaços em volta do `=`. `"$wl_pid"` usa o valor; as aspas duplas o mantêm como uma única palavra. `unset wl_pid` remove a variável; assim, um passo que falhou não consegue reutilizar silenciosamente um valor antigo.
- **Substituição de comando (command substitution).** `$(pwd -P)` executa um comando e usa a saída dele como valor.
- **Status de saída.** `$?` guarda o status do comando mais recente. Leia-o imediatamente, porque o comando seguinte o substitui.
- **Decisões.** `if COMMAND; then ... else ... fi` executa o primeiro ramo quando `COMMAND` devolve o status `0`; caso contrário, executa o segundo. `A && B` executa `B` somente se `A` teve sucesso; `A || B` executa `B` somente se `A` falhou. `test -e PATH` tem sucesso quando existe algo em `PATH`.
- **Padrões de texto.** `case "$wl_pid" in PATTERN) ... ;; esac` compara um texto com padrões. Neste módulo, ele rejeita um valor que é vazio (`''`), que contém qualquer coisa além de dígitos (`*[!0-9]*`) ou que começa com `0`. O que sobra é um número decimal positivo sem zeros à esquerda, a única forma de PID que os blocos passam ao `ps`.
- **Pausas.** `sleep 2` espera dois segundos e então termina.

## Recursos recomendados

Use-os para conferir um detalhe enquanto trabalha, não como uma lista de leitura a terminar antes. As páginas abaixo foram abertas e revisadas em **2026-12-09**. Elas podem ser lidas gratuitamente e sem conta. Os recursos estão em inglês.

| Recurso e publicador | Leia para | Escopo e limitações |
| --- | --- | --- |
| [Shell Command Language — The Open Group](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html) | Os [parâmetros especiais](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html#tag_19_05_02), como `$!` e `$$`, e os [sinais e o tratamento de erros](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html#tag_19_12), incluindo quando um trap é executado e quais sinais os comandos em segundo plano ignoram; O1, O4 | POSIX.1-2024 (IEEE Std 1003.1-2024, Issue 8). Um padrão denso: leia somente a seção indicada. Ele descreve o comportamento exigido, não como um shell específico se comporta |
| [ps](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/ps.html), [kill](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/kill.html) e [wait](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/wait.html) — The Open Group | As opções padrão `-p` e `-o` e os nomes das colunas, o significado de “defunct”, o que o `kill` informa por meio do seu status e sobre quais processos o `wait` consegue informar; O1, O2, O4 | Mesma edição. `stat` não é uma coluna padrão do `ps`. O status de saída do `ps` quando nenhum processo corresponde não é especificado |
| [head](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/head.html) e [tail](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/tail.html) — The Open Group | `-n` para as primeiras e as últimas linhas de um log; O3 | Mesma edição |
| [ps(1) — Linux manual page (procps-ng)](https://man7.org/linux/man-pages/man1/ps.1.html) | Os códigos de estado do processo, incluindo `Z` e `<defunct>`, no Linux; O2 | Descreve o `ps` do procps-ng, usado pela maioria das distribuições Linux. O macOS usa outro `ps`; use `man ps` no seu próprio sistema |
| [signal(7) — Linux manual page](https://man7.org/linux/man-pages/man7/signal.7.html) | As ações padrão de `TERM`, `HUP`, `INT` e `KILL`, e por que o `KILL` não pode ser tratado; O4 | Página específica do Linux. O comportamento geral desses sinais é comum ao Linux e ao macOS; os detalhes diferem |

As páginas de manual locais, como `man ps`, descrevem as versões instaladas no seu sistema; pressione `q` para sair do paginador. A revisão das fontes estabelece a intenção documentada, não que este laboratório foi executado com sucesso no seu sistema.

## Laboratórios práticos

### Praticar: investigar e encerrar um worker mal direcionado

**Objetivo:** executar um programa worker fornecido em primeiro plano e em segundo plano, ler os logs dele, reconhecer uma execução que não deve continuar, encerrá-la com uma solicitação `TERM` confirmada, verificar o resultado e observar uma execução que se conclui sozinha. Objetivos de aprendizagem: O1–O5.

Alguns blocos abaixo estão marcados como **infraestrutura do laboratório**. Eles criam arquivos fornecidos, exatamente como estão, para que todos trabalhem a partir dos mesmos programas e dados. A sintaxe deles não é avaliada, mas o módulo diz o que cada um cria e o que você deve conferir. Todos os programas, auxiliares, mensagens e linhas `STOP` deste módulo permanecem em inglês em todas as traduções, para que aquilo que você digita e vê corresponda ao que o módulo descreve.

O laboratório usa estes **rótulos de execução** (run labels): `run-1` a `run-4` nos passos abaixo, e `run-5`, `run-6` e assim por diante para qualquer tentativa repetida. Um rótulo de execução é único somente dentro do seu laboratório. Nunca reutilize um rótulo: uma nova tentativa sempre recebe o próximo rótulo não usado e um novo par de arquivos de log. `run-0` pertence a um registro histórico fornecido e não pode ser usado em uma nova execução.

#### 1. Inicie um shell de laboratório isolado

Comece no diretório pai pessoal que você escolheu para o pré-requisito (veja o [passo a passo do diretório inicial](terminal-file-operations.md#encontre-um-diretório-inicial) dele). Execute `pwd -P` e confirme primeiro a localização. Depois, inicie um shell filho, exatamente como no pré-requisito. Os valores vazios suprimem um arquivo de inicialização `ENV` e o histórico persistente apenas neste shell filho.

```sh
env ENV= HISTFILE= /bin/sh
```

Este shell é o seu **shell do laboratório**. Mantenha-o aberto até concluir o laboratório guiado: os programas que você inicia em segundo plano são filhos dele, e somente este shell pode solicitar o encerramento deles. Se você o fechar, use [retomar uma sessão interrompida](#retomar-uma-sessão-interrompida).

No shell do laboratório, crie o laboratório e entre nele. Este é o padrão de preparação do pré-requisito, com outro nome de diretório.

```sh
umask 077
set -C
unset lab_root
if mkdir ./process-and-log-inspection-lab &&
   cd ./process-and-log-inspection-lab &&
   lab_root=$(pwd -P); then
  printf 'Lab root: %s\n' "$lab_root"
  ls -ld .
else
  printf '%s\n' 'STOP: setup failed. Inspect the error before continuing.'
fi
```

**Ponto de verificação:** o caminho impresso termina em `/process-and-log-inspection-lab`, e o modo do diretório começa com `drwx------`. Registre o caminho de forma privada, para conseguir encontrar este espaço de trabalho de novo. Se o nome já existir, não o apague para liberar o nome: use [retomar uma sessão interrompida](#retomar-uma-sessão-interrompida) se for o laboratório que você registrou, ou escolha outro diretório pai pessoal. Não use `sudo`.

#### 2. Crie a estrutura do laboratório e confira o ps

```sh
mkdir ./bin ./input ./logs ./notes
ls -a .
command -v ps
printf 'command -v status: %s\n' "$?"
ps -o pid,ppid,args -p "$$"
printf 'ps status: %s\n' "$?"
```

**Ponto de verificação:** a listagem mostra `bin`, `input`, `logs` e `notes`. `command -v ps` imprime um caminho como `/bin/ps` ou `/usr/bin/ps`, com status `0`. O comando `ps` mostra um cabeçalho e uma única linha de processo: o PID dela é igual ao número que `$$` representa, que é o seu shell do laboratório, e o comando dela é o seu shell, por exemplo `/bin/sh`. Status `0`.

`bin` guarda os programas fornecidos, `input` guarda os arquivos de entrada deles, `logs` guarda um par de arquivos de log por execução, e `notes` guarda um chamado (ticket) fornecido. Se `command -v ps` não imprimir nada ou devolver um status diferente de zero, ou se a saída do `ps` não mostrar nenhuma linha para o seu shell, **pare**: este módulo precisa de um `ps` que funcione. Não instale software nem altere o seu sistema por causa deste laboratório; registre a limitação e continue apenas com os conceitos e as perguntas. Instalar um `ps` que funcione é uma decisão separada sobre o seu próprio computador, tomada fora deste módulo. Se você a tomar, volte e recomece do passo 1 com um laboratório novo, para que esta verificação seja executada de novo antes de qualquer passo posterior; o passo 1 recusa um nome de laboratório que já existe, então escolha outro diretório pai pessoal.

#### 3. Crie os programas e os dados fornecidos

Os próximos quatro blocos são **infraestrutura do laboratório**. Execute cada um uma única vez, a partir da raiz do laboratório. Com `set -C` ativo, cada bloco se recusa a substituir um arquivo que já existe. Se um bloco informar que um arquivo existe, não o execute de novo: use [retomar uma sessão interrompida](#retomar-uma-sessão-interrompida) para inspecionar o que há ali.

O primeiro bloco cria o `worker.sh`, o programa que você vai investigar. Ele lê um arquivo de lote (batch) à razão de uma linha por segundo, informa o progresso na saída padrão e os problemas no erro padrão, não escreve nenhum arquivo por conta própria e nunca envia um sinal a nenhum processo. As linhas de comentário dele declaram seus status de saída.

```sh
cat > ./bin/worker.sh <<'EOF'
#!/bin/sh
# worker.sh: supplied laboratory program for Local Processes and Logs.
# Usage: sh ./bin/worker.sh RUN BATCH
#   RUN is a lab run label from run-1 to run-99.
#   BATCH is an input file named ./input/NAME.txt.
# Reads its batch one line per second. Progress and the final summary line
# go to standard output; refusals and rejected lines go to standard error.
# It writes no file itself and never sends a signal to any process.
# It reads at most 120 lines; a longer batch ends with status 3.
# Exit status: 0 every line done; 1 finished, some lines rejected;
# 2 refused (invalid invocation or unusable batch); 3 stopped at the
# line limit, input not finished; 5 stopped on request (TERM, HUP, or INT).

max_lines=120

refuse() {
  printf 'worker: refused: %s\n' "$1" >&2
  exit 2
}

if test "$#" -ne 2; then
  refuse 'usage: sh ./bin/worker.sh RUN BATCH'
fi
run=$1
batch=$2
case "$run" in
  run-[1-9] | run-[1-9][0-9]) ;;
  *) refuse "invalid run label: $run" ;;
esac
case "$batch" in
  *..* | ./input/*/*) refuse "batch path not allowed: $batch" ;;
  ./input/?*.txt) ;;
  *) refuse "batch must be ./input/NAME.txt: $batch" ;;
esac
if test -h "$batch" || test ! -f "$batch" || test ! -r "$batch"; then
  refuse "batch is not a readable regular file: $batch"
fi

n=0
done_count=0
rejected=0

summary() {
  printf 'worker: run=%s end: %s, %s done, %s rejected\n' \
    "$run" "$1" "$done_count" "$rejected"
}

# A stop request is handled after the current one-second pause ends.
stop() {
  summary "stopped on request ($1), input not finished"
  exit 5
}
trap 'stop TERM' TERM
trap 'stop HUP' HUP
trap 'stop INT' INT

printf 'worker: run=%s pid=%s start batch=%s\n' "$run" "$$" "$batch"
while IFS= read -r line || test -n "$line"; do
  n=$((n + 1))
  if test "$n" -gt "$max_lines"; then
    summary "stopped at line limit $max_lines, input not finished"
    exit 3
  fi
  sleep 1
  case "$line" in
    item-[0-9][0-9][0-9])
      done_count=$((done_count + 1))
      printf 'worker: run=%s line=%s done %s\n' "$run" "$n" "$line"
      ;;
    *)
      rejected=$((rejected + 1))
      printf 'worker: run=%s line=%s rejected: not an item\n' "$run" "$n" >&2
      ;;
  esac
done < "$batch"
if test "$rejected" -eq 0; then
  summary 'finished'
  exit 0
fi
summary 'finished with rejected lines'
exit 1
EOF
```

O segundo bloco cria o `check-run.sh`, um auxiliar somente de leitura que responde a uma única pergunta: **determinada execução ainda está ativa?** Ele lê os dois arquivos de log da execução, obtém o PID da linha de inicialização dela, confere se o `ps` funciona e observa esse PID agora. Ele imprime as evidências que usou e uma linha de veredito:

- `VERDICT: ACTIVE` (status `1`): um processo com o PID registrado executa exatamente o comando que essa execução iniciou.
- `VERDICT: ENDED` (status `0`): o log tem uma linha final `end:`, e um `ps` que funciona não mostra nenhum processo em execução com o PID e o comando registrados. O PID pode estar ausente, pertencer a outro comando ou ser de um processo que já terminou (defunct).
- `VERDICT: NOT STARTED` (status `0`): o programa se recusou a iniciar, não escreveu a linha de inicialização, e a recusa dele está no log de erros.
- `VERDICT: UNRESOLVED` (status `2`): falta alguma coisa, algo está ilegível ou ambíguo, ou o `ps` não funcionou. Trate esse veredito como “desconhecido”, nunca como “terminado”. Um comando que o `ps` mostra só em parte, como o começo do comando esperado, também é ambíguo; veja [se o ps encurtar o comando](#se-o-ps-encurtar-o-comando).

```sh
cat > ./bin/check-run.sh <<'EOF'
#!/bin/sh
# check-run.sh: supplied laboratory helper. It only reads and observes.
# It never sends a signal and never creates, changes, or removes a file.
# Usage: sh BIN/check-run.sh RUN
# Run it from the directory that contains ./logs. It reads ./logs/RUN.out
# and ./logs/RUN.err and observes the PID recorded in the startup line.
# Verdicts and exit status:
#   ENDED (0)        the log has a final "end:" line, and a working ps
#                    shows no running process with the recorded PID and
#                    expected command
#   NOT STARTED (0)  the program refused to start and wrote no startup line
#   ACTIVE (1)       a process with the recorded PID runs the expected command
#   UNRESOLVED (2)   evidence is missing or ambiguous, or ps did not work

verdict() {
  printf 'VERDICT: %s\n' "$1"
  exit "$2"
}

if test "$#" -ne 1; then
  printf '%s\n' 'check-run: usage: sh BIN/check-run.sh RUN'
  verdict UNRESOLVED 2
fi
run=$1
case "$run" in
  run-[1-9] | run-[1-9][0-9] | ch-[1-9] | ch-[1-9][0-9]) ;;
  *) printf 'check-run: invalid run label: %s\n' "$run"; verdict UNRESOLVED 2 ;;
esac
out=./logs/$run.out
err=./logs/$run.err
if test -h "$out" || test ! -f "$out" || test -h "$err" || test ! -f "$err"; then
  printf 'Logs: %s or %s is missing or not a regular file.\n' "$out" "$err"
  verdict UNRESOLVED 2
fi

first=$(head -n 1 "$out")
first_status=$?
last=$(tail -n 1 "$out")
last_status=$?
errfirst=$(head -n 1 "$err")
errfirst_status=$?
if test "$first_status" -ne 0 || test "$last_status" -ne 0 ||
   test "$errfirst_status" -ne 0; then
  printf '%s\n' 'Logs: a log file could not be read.'
  verdict UNRESOLVED 2
fi

case "$first" in
  "worker: run=$run pid="*" start batch="*)
    prog=worker
    rest=${first#"worker: run=$run pid="}
    pid=${rest%%" "*}
    batch=${first#*" start batch="}
    expected="sh ./bin/worker.sh $run $batch"
    ;;
  "exporter: run=$run pid="*" start")
    prog=exporter
    rest=${first#"exporter: run=$run pid="}
    pid=${rest%%" "*}
    expected="sh ./bin/exporter.sh $run"
    ;;
  '')
    if test ! -s "$out"; then
      case "$errfirst" in
        'worker: refused: '* | 'exporter: refused: '*)
          printf 'Error log: %s\n' "$errfirst"
          printf '%s\n' 'Observation: the program refused to start and wrote no startup line.'
          verdict 'NOT STARTED' 0
          ;;
      esac
    fi
    printf '%s\n' 'Logs: no startup line and no recorded refusal.'
    verdict UNRESOLVED 2
    ;;
  *)
    printf 'Logs: unrecognized first line: %s\n' "$first"
    verdict UNRESOLVED 2
    ;;
esac
case "$pid" in
  '' | *[!0-9]* | 0* | ??????????*)
    printf '%s\n' 'Logs: the startup line has no valid PID.'
    verdict UNRESOLVED 2
    ;;
esac
case "$last" in
  "$prog: run=$run end: "*) complete=yes ;;
  *) complete=no ;;
esac
printf 'Startup line: %s\n' "$first"
printf 'Last line:    %s\n' "$last"
printf 'Recorded PID: %s\n' "$pid"
printf 'Expected:     %s\n' "$expected"

# Check that ps works by observing this helper's own process.
self=$(ps -o pid= -p "$$")
self_status=$?
case "$self" in
  '' | *[![:digit:][:blank:]]*) self_ok=no ;;
  *) self_ok=yes ;;
esac
if test "$self_status" -ne 0 || test "$self_ok" = no || test "$self" -ne "$$"; then
  printf '%s\n' 'Inspection: ps could not observe this helper, so its results cannot be trusted.'
  verdict UNRESOLVED 2
fi

args=$(ps -o args= -p "$pid")
ps_status=$?
if test "$ps_status" -eq 0 && test -n "$args"; then
  printf 'Process %s command: %s\n' "$pid" "$args"
  if test "$args" = "$expected"; then
    printf '%s\n' 'Observation: a process with the recorded PID runs the expected command.'
    verdict ACTIVE 1
  fi
  # ps may print a shortened command, for example to fit a width setting.
  # The beginning of the expected command is not proof of a different one.
  case "$expected" in
    "$args"*)
      printf '%s\n' 'Inspection: ps may have shortened the command; the result is ambiguous.'
      verdict UNRESOLVED 2
      ;;
  esac
  case "$args" in
    *'<defunct>'*) observation='the process with the recorded PID has terminated (defunct)' ;;
    *) observation='the recorded PID now belongs to a different command' ;;
  esac
elif test "$ps_status" -ne 0 && test -z "$args"; then
  observation='a working ps shows no process with the recorded PID'
else
  printf 'Inspection: ps returned status %s and output "%s"; the result is ambiguous.\n' \
    "$ps_status" "$args"
  verdict UNRESOLVED 2
fi
printf 'Observation: %s.\n' "$observation"
if test "$complete" = yes; then
  verdict ENDED 0
fi
printf '%s\n' 'Logs: no final "end:" line. The run may have been stopped abruptly, or its log is incomplete.'
verdict UNRESOLVED 2
EOF
```

O terceiro bloco cria o `confirm-target.sh`, o auxiliar somente de leitura pelo qual você precisa passar antes de qualquer sinal. Ele responde: **este shell pode solicitar `TERM` para este PID?** Ele imprime `CONFIRMED` (confirmado), com status `0`, somente quando todas as verificações passam: os dois números são PIDs decimais positivos; o `check-run.sh` informa que a execução está `ACTIVE`; a linha de inicialização da execução registra o mesmo PID; o log ainda não tem a linha final; e o `ps` mostra que o pai do processo é o shell indicado. Caso contrário, ele imprime `NOT CONFIRMED` (não confirmado) e o motivo, com status `1`.

```sh
cat > ./bin/confirm-target.sh <<'EOF'
#!/bin/sh
# confirm-target.sh: supplied laboratory helper. It only reads and observes.
# It never sends a signal and never creates, changes, or removes a file.
# Usage: sh BIN/confirm-target.sh RUN PID SHELL-PID
# Run it from the directory that contains ./logs. It answers one question:
# may the shell whose PID is SHELL-PID request TERM for PID? It confirms
# only when all of these hold:
#   PID and SHELL-PID are positive decimal numbers without leading zeros;
#   check-run.sh, in the same directory as this helper, reports RUN ACTIVE;
#   the startup line of RUN records PID;
#   the log of RUN has no final "end:" line yet;
#   ps reports SHELL-PID as the parent of PID.
# These checks and a later kill are separate actions, not one atomic step.
# Exit status: 0 CONFIRMED; 1 NOT CONFIRMED (including usage errors).

not_confirmed() {
  printf 'NOT CONFIRMED: %s\n' "$1"
  exit 1
}
valid_pid() {
  case "$1" in
    '' | *[!0-9]* | 0* | ??????????*) return 1 ;;
  esac
  return 0
}

if test "$#" -ne 3; then
  not_confirmed 'usage: sh BIN/confirm-target.sh RUN PID SHELL-PID'
fi
run=$1
pid=$2
shell_pid=$3
valid_pid "$pid" || not_confirmed "not a positive decimal process ID: '$pid'"
valid_pid "$shell_pid" || not_confirmed "not a positive decimal shell PID: '$shell_pid'"

here=${0%/*}
sh "$here/check-run.sh" "$run"
check_status=$?
if test "$check_status" -ne 1; then
  not_confirmed "check-run.sh did not report $run as ACTIVE (status $check_status)"
fi
first=$(head -n 1 "./logs/$run.out") || not_confirmed 'the startup line could not be read'
case "$first" in
  *" run=$run pid=$pid start"*) ;;
  *) not_confirmed "the startup line of $run does not record PID $pid" ;;
esac
last=$(tail -n 1 "./logs/$run.out") || not_confirmed 'the last log line could not be read'
case "$last" in
  *" run=$run end: "*) not_confirmed "the log of $run already has a final line" ;;
esac
ppid=$(ps -o ppid= -p "$pid")
ppid_status=$?
case "$ppid" in
  '' | *[![:digit:][:blank:]]*)
    not_confirmed "ps did not report a parent PID (status $ppid_status)" ;;
esac
if test "$ppid_status" -ne 0; then
  not_confirmed "ps returned status $ppid_status"
fi
if test "$ppid" -ne "$shell_pid"; then
  not_confirmed "the parent of $pid is not shell $shell_pid"
fi
printf 'CONFIRMED: PID %s is the active %s run started by shell %s.\n' \
  "$pid" "$run" "$shell_pid"
exit 0
EOF
```

O quarto bloco cria os lotes de entrada, um par de logs históricos e um chamado. `batch-a.txt` tem cinco linhas, uma delas malformada. `batch-b.txt` tem quatro linhas válidas. `batch-old.txt` tem 150 linhas, produzidas por um laço curto. `run-0.out` e `run-0.err` são **registros históricos**, copiados ontem de outro computador; o PID que aparece neles não se refere a nenhum processo do seu computador. `ticket.txt` é um chamado sintético da equipe.

```sh
printf '%s\n' item-001 item-002 item-03 item-004 item-005 > ./input/batch-a.txt
printf '%s\n' item-101 item-102 item-103 item-104 > ./input/batch-b.txt
i=201
while test "$i" -le 350; do
  printf 'item-%03d\n' "$i"
  i=$((i + 1))
done > ./input/batch-old.txt
printf '%s\n' 'worker: run=run-0 pid=4242 start batch=./input/batch-yesterday.txt' \
  'worker: run=run-0 line=1 done item-901' \
  'worker: run=run-0 line=3 done item-903' \
  'worker: run=run-0 end: finished with rejected lines, 2 done, 1 rejected' > ./logs/run-0.out
printf '%s\n' 'worker: run=run-0 line=2 rejected: not an item' > ./logs/run-0.err
printf '%s\n' 'Ticket LAB-17 (synthetic)' \
  'The batch ./input/batch-old.txt was retired yesterday.' \
  'Processing it again repeats work that is already finished.' \
  'Current work uses ./input/batch-b.txt.' > ./notes/ticket.txt
ls -a ./bin ./input ./logs ./notes
```

**Ponto de verificação:** `bin` contém `check-run.sh`, `confirm-target.sh` e `worker.sh`; `input` contém `batch-a.txt`, `batch-b.txt` e `batch-old.txt`; `logs` contém `run-0.err` e `run-0.out`; `notes` contém `ticket.txt`. Não existe mais nada. Você executa os programas com `sh ./bin/NAME.sh`, que só precisa de permissão de leitura; portanto, nenhum `chmod` é necessário.

#### 4. Leia o worker antes de executá-lo

Leia o programa com `cat ./bin/worker.sh`. Antes de executar qualquer coisa, anote as suas previsões:

- Quais linhas vão para a saída padrão e quais vão para o erro padrão?
- Quanto tempo leva uma execução com `batch-a.txt`, e com qual status de saída ela termina?
- O que o programa faz quando recebe `TERM` durante uma pausa de um segundo, e qual status ele devolve?
- O que acontece com um lote que tem mais de 120 linhas?

Você não precisa entender todas as linhas. O bloco de comentários no topo declara o contrato, e as linhas que começam com `printf` mostram todas as mensagens que ele pode escrever. `trap 'stop TERM' TERM` significa “quando o `TERM` chegar, execute `stop`”, e `stop` escreve a linha final e sai com `5`. `while ... done < "$batch"` lê o lote uma linha por vez.

#### 5. Execute em primeiro plano e leia os dois logs

Execute o worker em primeiro plano, com os dois fluxos dele em um novo par de arquivos, e leia o status imediatamente:

```sh
sh ./bin/worker.sh run-1 ./input/batch-a.txt >./logs/run-1.out 2>./logs/run-1.err
printf 'Exit status: %s\n' "$?"
```

**Ponto de verificação:** nenhum prompt aparece durante cerca de cinco segundos, porque o shell espera pelo programa em primeiro plano. Depois, o status é `1`. Leia os dois arquivos:

```sh
cat ./logs/run-1.out
cat ./logs/run-1.err
```

**Resultado esperado:** `run-1.out` começa com `worker: run=run-1 pid=`, seguido de um número e de ` start batch=./input/batch-a.txt`, tem quatro linhas `done`, para as linhas 1, 2, 4 e 5, e termina com `worker: run=run-1 end: finished with rejected lines, 4 done, 1 rejected`. `run-1.err` contém uma única linha, `worker: run=run-1 line=3 rejected: not an item`. O programa não quebrou: ele concluiu o trabalho, informou uma linha rejeitada no erro padrão e escolheu o status `1` para dizer isso.

**Falha intencional esperada:** execute exatamente o mesmo comando de novo.

```sh
sh ./bin/worker.sh run-1 ./input/batch-a.txt >./logs/run-1.out 2>./logs/run-1.err
printf 'Exit status: %s\n' "$?"
```

O shell se recusa a criar `./logs/run-1.out`, porque o arquivo existe e `set -C` está ativo. O programa nem chega a iniciar, e o status é diferente de zero; o valor varia entre shells. Confirme com `cat ./logs/run-1.out` que o log da primeira execução está inalterado. Uma nova tentativa sempre precisa de um novo rótulo de execução. O segundo redirecionamento nem foi tentado; portanto, nenhum arquivo parcial foi criado.

#### 6. Separe as evidências históricas da execução atual

Leia os registros históricos:

```sh
cat ./logs/run-0.out
cat ./logs/run-0.err
```

Eles descrevem uma execução com o rótulo `run-0`, de um lote que não existe no seu laboratório, com o PID `4242`. Anote o que esses registros conseguem e o que não conseguem dizer a você. Eles mostram que houve uma linha rejeitada em uma execução anterior. Não mostram nada sobre a `run-1` nem sobre qualquer processo em execução agora. O número `4242` pode pertencer a um processo do seu computador que não tem relação nenhuma com isso, ou a nenhum; não o procure e nunca o use em nenhuma ação.

**Opcional:** o `grep` procura texto em arquivos. `grep -F -n 'rejected' ./logs/run-0.err ./logs/run-1.err` imprime cada linha que contém o texto literal `rejected` (`-F`), com o nome do arquivo e o número da linha (`-n`). O status `0` significa que pelo menos uma linha correspondeu, `1` significa que nenhuma linha correspondeu, e um status maior que `1` significa que o próprio `grep` falhou, por exemplo porque falta um arquivo. “Nenhuma correspondência” é um resultado; um erro não é.

#### 7. Um início em segundo plano que falha depois que o prompt volta

Este passo mostra que um início em segundo plano não é evidência de uma execução bem-sucedida. Ele pede ao worker que leia um lote que não existe.

**Falha intencional esperada:**

```sh
unset wl_pid
if test -e ./logs/run-2.out || test -e ./logs/run-2.err; then
  printf '%s\n' 'STOP: logs for run-2 already exist. Use the next unused run label.'
else
  sh ./bin/worker.sh run-2 ./input/batch-c.txt >./logs/run-2.out 2>./logs/run-2.err &
  wl_pid=$!
  printf 'Started in the background. Recorded PID: %s\n' "$wl_pid"
fi
```

O primeiro teste se recusa a iniciar se os logs desta execução já existirem; assim, o bloco nunca mistura duas execuções. Caso contrário, a linha que termina com `&` inicia o worker em segundo plano, e a linha seguinte salva `$!` em `wl_pid` imediatamente.

**Ponto de verificação:** o prompt volta na hora e um PID é impresso. O seu shell também pode imprimir um aviso de job, agora ou antes de um prompt posterior. Agora olhe as evidências:

```sh
sleep 1
cat ./logs/run-2.out
cat ./logs/run-2.err
sh ./bin/check-run.sh run-2
printf 'check-run status: %s\n' "$?"
```

**Resultado esperado:** `run-2.out` está vazio. `run-2.err` contém `worker: refused: batch is not a readable regular file: ./input/batch-c.txt`. O auxiliar imprime a recusa, `Observation: the program refused to start and wrote no startup line.` e `VERDICT: NOT STARTED`, com status `0`. O shell iniciou um processo, e esse processo se recusou a trabalhar e terminou. Se o auxiliar imprimir `UNRESOLVED` porque o log de erros ainda está vazio, espere dois segundos e execute as quatro linhas mais uma vez; se continuar `UNRESOLVED`, pare e inspecione.

#### 8. Inicie a execução mal direcionada e registre a identidade dela

O runbook de um colega de equipe diz para iniciar a próxima execução com `./input/batch-old.txt`. Você vai reproduzir esse erro de propósito, para praticar uma solicitação de encerramento segura. **Antes de executar este bloco, leia uma vez os passos 9 a 11,** para saber o que você vai fazer.

Você tem tempo: o worker gasta um segundo por linha, e este lote tem mais linhas do que o limite de 120 linhas dele; por isso, a execução dura cerca de dois minutos e depois termina sozinha, ao atingir o limite. Nenhum passo exige rapidez, e este laboratório não é uma avaliação de velocidade. Se a execução terminar antes de você solicitar o encerramento, o módulo diz como continuar.

```sh
unset wl_pid
if test -e ./logs/run-3.out || test -e ./logs/run-3.err; then
  printf '%s\n' 'STOP: logs for run-3 already exist. Use the next unused run label.'
else
  sh ./bin/worker.sh run-3 ./input/batch-old.txt >./logs/run-3.out 2>./logs/run-3.err &
  wl_pid=$!
  printf 'Started in the background. Recorded PID: %s\n' "$wl_pid"
fi
```

Confirme que o início deu certo:

```sh
sleep 2
sh ./bin/check-run.sh run-3
printf 'check-run status: %s\n' "$?"
```

**Ponto de verificação:** o PID registrado que o primeiro bloco imprimiu é igual ao `Recorded PID` que o auxiliar lê na linha de inicialização da execução. O auxiliar informa `Process ... command: sh ./bin/worker.sh run-3 ./input/batch-old.txt` e depois `VERDICT: ACTIVE`, com status `1`. Anote o valor de `wl_pid` e o horário. Qualquer outro veredito significa que o início não produziu a execução esperada: não continue para o passo 10 e inspecione os dois arquivos de log. O que você pode fazer em seguida depende do veredito:

- `NOT STARTED` ou `ENDED`: nenhuma execução com esse rótulo está ativa; portanto, você pode iniciar uma nova tentativa com o próximo rótulo não usado, trocando o rótulo em todos os blocos dos passos 8 a 11, como descrito no passo 10.
- `UNRESOLVED`: não inicie outra execução, não envie nenhum sinal e não apague nada. Siga a linha `UNRESOLVED` da [tabela de retomada](#retomar-uma-sessão-interrompida). Se o auxiliar imprimiu `Inspection: ps may have shortened the command; the result is ambiguous.`, siga, em vez disso, [se o ps encurtar o comando](#se-o-ps-encurtar-o-comando).

#### 9. Inspecione o processo e o log dele

Observe o processo e o log dele. O bloco `case` confere primeiro se `wl_pid` contém um número decimal positivo, para que um valor vazio ou danificado nunca seja passado ao `ps`:

```sh
case "$wl_pid" in
  '' | *[!0-9]* | 0*)
    printf '%s\n' 'STOP: wl_pid does not hold a valid process ID.'
    ;;
  *)
    printf 'This lab shell: %s\n' "$$"
    ps -o pid,ppid,user,etime,args -p "$wl_pid"
    printf 'ps status: %s\n' "$?"
    ;;
esac
head -n 1 ./logs/run-3.out
tail -n 3 ./logs/run-3.out
cat ./logs/run-3.err
```

Execute este bloco **duas vezes**, com cerca de dez segundos de intervalo. Enquanto a execução estiver ativa, mantenha as anotações curtas: para cada vez que executar o bloco, anote o PID, o PPID, o tempo decorrido, o número da última linha `done` e se o log de erros está vazio. Você vai escrevê-las por extenso depois do passo 11.

**Ponto de verificação:** em cada vez, o `ps` mostra uma única linha: o PID é igual a `wl_pid`, o PPID é igual ao número do shell do laboratório, o usuário é a sua conta, o tempo decorrido aumentou entre as duas vezes, e o comando é `sh ./bin/worker.sh run-3 ./input/batch-old.txt`. O número da última linha `done` aumentou. O log de erros está vazio. O formato das colunas pode ser diferente no seu sistema.

**Se o comando aparecer cortado na sua tela.** Com suas cinco colunas, esta linha do `ps` pode ter mais de 80 caracteres de largura. Em um terminal estreito, o `ps` pode encurtar o que mostra para caber na tela; assim, o comando pode terminar antes do fim, por exemplo depois de `./input/batch-old.`. Isso não foi testado: o ambiente de referência usou um terminal muito mais largo. Um comando encurtado na sua tela não é evidência de identidade em nenhum dos dois sentidos. Ele não mostra que o processo é o worker, e não mostra que é um programa diferente. Compare as partes que você consegue ver, o PID, o PPID e o começo do comando, e confie nos auxiliares quanto à identidade: a linha `Process ... command:` do auxiliar, no passo 8, é o comando que ele conferiu, e, se o próprio auxiliar vir um comando encurtado até o começo, ele diz isso e informa `UNRESOLVED` em vez de `ACTIVE`; veja [se o ps encurtar o comando](#se-o-ps-encurtar-o-comando). Um comando encurtado nunca autoriza um sinal. Somente o auxiliar de confirmação do passo 10 decide se uma solicitação `TERM` pode ser enviada.

Agora faça o diagnóstico, antes de continuar. Leia o chamado com `cat ./notes/ticket.txt` e compare-o com a linha de inicialização. Decida se esta execução deve continuar e escreva essa decisão em uma ou duas frases, junto com as evidências em que ela se apoia. Por exemplo: a linha de inicialização indica `batch-old.txt`; o chamado diz que esse lote foi aposentado e que processá-lo de novo repete trabalho já concluído; portanto, esta execução não deve continuar. Você precisa chegar a esse diagnóstico antes do passo 10, porque uma solicitação `TERM` só se justifica por evidências que você já anotou. Se a execução terminar enquanto você ainda estiver escrevendo, isso não é um fracasso: os passos 10 e 11 mostram como continuar.

Depois do passo 11, preencha nas suas anotações pessoais uma tabela de três colunas, usando as suas anotações curtas:

| Observação (o que você viu) | Conclusão (o que decorre disso) | Suposição ou incógnita (o que você não conferiu) |
| --- | --- | --- |

Por exemplo: a linha de inicialização indica `batch-old.txt` (observação); o chamado diz que esse lote foi aposentado e que processá-lo repete trabalho já concluído (observação); esta execução está repetindo trabalho já concluído e não deve continuar (conclusão). Um log de erros vazio não mostra que o trabalho está correto; o trabalho está errado, embora nada tenha sido rejeitado.

**Observações opcionais,** não exigidas para a conclusão:

- `ps -o pid,stat -p "$wl_pid"` mostra o estado do processo. Espere um estado que começa com `S`, porque o worker passa quase todo o tempo em `sleep`. Isso mostra que ele está esperando um temporizador, não que está travado.
- `ps -A -o pid,ppid,args` lista todos os processos que você tem permissão para ver, com os pais deles. A lista pode ser longa. Procure uma linha cujo PPID seja igual a `wl_pid` e cujo comando seja `sleep 1`: esse é o filho atual do worker. Ele muda a cada segundo. Apenas leia essa lista. Nunca escolha, a partir de uma listagem, um processo para receber um sinal.

#### 10. Solicite o encerramento somente para o alvo confirmado

As evidências justificam encerrar esta execução: ela repete trabalho já concluído, e o chamado indica o lote correto. O bloco abaixo executa o auxiliar de confirmação e envia `TERM` somente se o auxiliar confirmar o alvo. Depois, ele informa com honestidade o resultado da própria solicitação do sinal.

```sh
if sh ./bin/confirm-target.sh run-3 "$wl_pid" "$$"; then
  kill -s TERM "$wl_pid"
  kill_status=$?
  if test "$kill_status" -eq 0; then
    printf 'TERM request accepted for PID %s. Termination is not yet observed.\n' "$wl_pid"
  else
    printf 'STOP: the TERM request failed with status %s. Do not retry. Observe only.\n' "$kill_status"
  fi
else
  printf '%s\n' 'STOP: target not confirmed. No signal was sent.'
fi
```

**Ponto de verificação:** a saída do auxiliar termina com `VERDICT: ACTIVE`, vindo do `check-run.sh`, e com `CONFIRMED: PID ... is the active run-3 run started by shell ...`, seguidos de `TERM request accepted for PID ... Termination is not yet observed.` (a solicitação foi aceita; o encerramento ainda não foi observado).

Se, em vez disso, aparecer uma linha `STOP`, leia qual delas é. `STOP: target not confirmed. No signal was sent.` significa que o auxiliar recusou e o `kill` nem foi executado. `STOP: the TERM request failed with status ...` significa que o `kill` foi executado e a solicitação dele falhou. Nos dois casos, **não** execute o bloco de novo e não tente outro sinal. O motivo mais comum é que a execução já terminou: ela atingiu o limite de 120 linhas. Continue com o passo 11, que mostra o que aconteceu. Se o passo 11 mostrar que a execução terminou sozinha, com o veredito `ENDED`, registre a linha final dela e depois repita os passos 8 a 11 com o próximo rótulo de execução não usado, `run-5`, trocando `run-3` por `run-5` em todos os blocos desses passos. Se o passo 11 mostrar `ACTIVE` ou `UNRESOLVED`, siga o passo 11 e não inicie outra execução. Os rótulos e os arquivos de log das tentativas anteriores ficam como estão.

#### 11. Verifique o resultado

Uma solicitação não é um resultado. Observe a execução com um número limitado de verificações:

```sh
sleep 2
sh ./bin/check-run.sh run-3
printf 'check-run status: %s\n' "$?"
tail -n 2 ./logs/run-3.out
```

**Resultado esperado:** a última linha do log é `worker: run=run-3 end: stopped on request (TERM), input not finished,`, seguida das contagens. O auxiliar observa que um `ps` que funciona não mostra mais o worker no PID registrado e imprime `VERDICT: ENDED`, com status `0`. Dois fatos separados sustentam isso: o worker informou que tratou a solicitação, e o processo dele não foi mais observado em execução. Como o worker só tratou o `TERM` depois que o `sleep 1` atual terminou, esse filho já tinha terminado.

Se o veredito for `ACTIVE`, execute o mesmo bloco de novo, **no máximo mais duas vezes**. Se o worker continuar `ACTIVE` depois da terceira verificação, pare: não envie outro sinal e não use nenhum outro sinal. Espere cerca de dois minutos e execute o bloco mais uma vez. Se ele continuar `ACTIVE`, ou se alguma verificação imprimir `UNRESOLVED`, pare e busque ajuda; não faça a limpeza. Há uma exceção para um `UNRESOLVED` que vem depois de uma verificação `ACTIVE` da mesma execução: se o auxiliar imprimiu as duas linhas descritas em [se uma execução terminar enquanto o auxiliar a verifica](#se-uma-execução-terminar-enquanto-o-auxiliar-a-verifica), você pode executar este bloco mais **uma única** vez, como aquela seção explica.

Se a execução já tinha terminado antes da sua solicitação, a linha final é `worker: run=run-3 end: stopped at line limit 120, input not finished,`, seguida das contagens, e o veredito é `ENDED`. O worker processou apenas parte da entrada e disse isso com o status `3`; ele não alegou sucesso.

Agora preencha a tabela de observações que você começou no passo 9, usando as suas anotações curtas e as evidências dos passos 10 e 11.

**Opcional:** obtenha o status de saída com `wait`, que informa sobre os comandos em segundo plano iniciados por este shell:

```sh
wait "$wl_pid"
printf 'wait status: %s\n' "$?"
```

O worker escolheu o status `5` para “stopped on request” e o `3` para o encerramento ao atingir o limite de linhas, e o `wait` só informa esse status se este shell ainda o guarda. Um shell pode deixar de guardar o status de um job em segundo plano depois de ter informado que esse job terminou. No laboratório de referência em Linux, o `sh` interativo (`dash`) imprimiu um aviso de conclusão como `[1] + Done(5)`, seguido do comando, e um `wait` executado depois desse aviso imprimiu `127`: o shell não conhecia mais aquele PID. Outro shell, ou o mesmo shell em outra situação, ainda pode imprimir `5` ou `3`. De qualquer forma, o `wait` é só uma observação a mais; a linha final do log e o veredito do auxiliar continuam sendo a sua evidência. Um status maior que 128 significaria que o processo foi encerrado por um sinal que ele **não** tratou; isso não é esperado aqui.

#### 12. Observe uma conclusão natural

Inicie uma execução com o lote correto e espere por ela. O `wait` segura o prompt até a execução terminar, o que leva cerca de quatro segundos:

```sh
unset wl_pid
if test -e ./logs/run-4.out || test -e ./logs/run-4.err; then
  printf '%s\n' 'STOP: logs for run-4 already exist. Use the next unused run label.'
else
  sh ./bin/worker.sh run-4 ./input/batch-b.txt >./logs/run-4.out 2>./logs/run-4.err &
  wl_pid=$!
  printf 'Started in the background. Recorded PID: %s\n' "$wl_pid"
  wait "$wl_pid"
  printf 'wait status: %s\n' "$?"
fi
cat ./logs/run-4.out
cat ./logs/run-4.err
sh ./bin/check-run.sh run-4
printf 'check-run status: %s\n' "$?"
```

**Resultado esperado:** `wait status: 0`. O log termina com `worker: run=run-4 end: finished, 4 done, 0 rejected`. O log de erros está vazio. O auxiliar imprime `VERDICT: ENDED`, com status `0`. Isto é um trabalho completo e bem-sucedido: todas as linhas foram processadas, nada foi rejeitado, o programa escolheu o status `0` e o processo dele terminou.

#### 13. Confirme o ciclo de vida antes de uma pausa

Antes de fazer uma pausa ou de continuar para o desafio, confirme que nenhuma execução do laboratório está ativa. Execute o auxiliar uma vez para **cada rótulo de execução que você iniciou**: `run-1` a `run-4`, mais as tentativas repetidas, se houver, como `run-5`.

```sh
sh ./bin/check-run.sh run-1
sh ./bin/check-run.sh run-2
sh ./bin/check-run.sh run-3
sh ./bin/check-run.sh run-4
```

**Ponto de verificação:** todos os vereditos são `ENDED`, exceto o da `run-2`, que é `NOT STARTED`. Só então este é um ponto seguro para pausar. Não deixe um programa do laboratório em execução durante uma pausa. Se algum veredito for `ACTIVE`, espere por essa execução como descrito no passo 11. Se algum veredito for `UNRESOLVED`, pare e investigue antes de fazer qualquer outra coisa.

Mantenha o laboratório para o desafio e para a avaliação.

#### Retomar uma sessão interrompida

Use este caminho se você fechou o shell do laboratório ou perdeu a noção do estado dele. Um shell novo é um processo diferente: não foi ele que iniciou as execuções anteriores; portanto, ele pode **observá-las**, mas **nunca** deve lhes enviar sinais. Retomar não recria arquivos nem inicia as execuções de novo.

Inicie um novo shell do laboratório:

```sh
env ENV= HISTFILE= /bin/sh
```

No bloco abaixo, **substitua o texto de exemplo entre aspas pelo caminho absoluto exato do laboratório que você registrou**, mantendo as aspas. Não use um caminho adivinhado. O texto de exemplo, de propósito, não identifica um espaço de trabalho real.

```sh
unset lab_root
unset wl_pid
if cd '/replace-with-your-recorded-path/process-and-log-inspection-lab' &&
   lab_root=$(pwd -P); then
  umask 077
  set -C
  printf 'Resumed lab root: %s\n' "$lab_root"
  ls -ld .
  ls -a ./bin ./input ./logs ./notes
else
  unset lab_root
  printf '%s\n' 'STOP: the recorded lab could not be opened.'
fi
```

**Ponto de verificação:** o caminho impresso corresponde ao caminho que você registrou, o modo começa com `drwx------`, e você reconhece todos os arquivos. Pare diante de um caminho inesperado ou de arquivos desconhecidos. Depois, para cada rótulo de execução que tem arquivos de log em `./logs`, exceto o histórico `run-0`, execute `sh ./bin/check-run.sh LABEL` com esse rótulo, por exemplo `sh ./bin/check-run.sh run-3`.

| Veredito que você observa | Próxima ação segura |
| --- | --- |
| `ENDED` ou `NOT STARTED` para todas as execuções | Continue com o próximo passo não concluído. Se esse passo iniciar uma execução, use o próximo rótulo de execução não usado. |
| `ACTIVE` para uma execução | Você não tem mais o shell de laboratório original dessa execução; portanto, não pode lhe enviar sinais. Espere e observe: execute o mesmo auxiliar de novo a cada 30 segundos. Uma execução do worker termina sozinha, nominalmente em até cerca de dois minutos depois de iniciada. Quando o veredito passar a `ENDED`, continue. Se ele continuar `ACTIVE` depois de cerca de três minutos, pare e busque ajuda. |
| `UNRESOLVED` | Não envie sinais, não inicie nem remova nada. Leia as evidências que o auxiliar imprimiu. Se elas disserem que o `ps` não funcionou, o estado não pode ser estabelecido. Pare e busque ajuda. Se disserem que o `ps` pode ter encurtado o comando, veja [se o ps encurtar o comando](#se-o-ps-encurtar-o-comando). Se a sua verificação anterior mais recente da mesma execução deu `ACTIVE` e a saída mostra as duas linhas descritas em [se uma execução terminar enquanto o auxiliar a verifica](#se-uma-execução-terminar-enquanto-o-auxiliar-a-verifica), você pode repetir a observação uma única vez, como aquela seção explica. |
| O próprio auxiliar está faltando ou foi alterado | Pare. Sem ele, você não consegue estabelecer o estado com segurança. |

Se você retomar depois do passo 8 e antes de concluir o passo 11, não poderá mais solicitar o encerramento da execução daquele passo. Deixe-a terminar sozinha, como descrito acima, e depois repita os passos 8 a 11 com o próximo rótulo de execução não usado.

#### Se o ps encurtar o comando

Esta seção trata da comparação feita pelo próprio auxiliar. Um comando cortado apenas na sua tela, na linha do `ps` que você mesmo vê no passo 9, é outra situação, descrita no [passo 9](#9-inspecione-o-processo-e-o-log-dele).

Em alguns sistemas, ou com algumas configurações, o `ps` corta um comando longo em uma largura fixa mesmo quando a saída dele vai para um auxiliar, e não para a sua tela. Uma causa conhecida é uma variável de ambiente `COLUMNS` que o seu shell do laboratório herdou. Nesse caso, o auxiliar vê apenas o começo do comando esperado. Ele imprime `Inspection: ps may have shortened the command; the result is ambiguous.` e informa `UNRESOLVED`, porque o começo de um comando não mostra de qual processo se trata.

Você pode repetir **somente a observação** sem essa variável: `( unset COLUMNS; sh ./bin/check-run.sh run-3 )`, com o rótulo da execução no lugar de `run-3`. Os parênteses executam os dois comandos em uma cópia temporária do seu shell, chamada subshell; assim, o `unset` não altera o seu shell do laboratório. O caminho do auxiliar depende de onde você está: no laboratório guiado, a partir da raiz do laboratório, ele é `./bin/check-run.sh`; no desafio, a partir do diretório do desafio, ele é `../bin/check-run.sh`, com um rótulo do desafio, como `ch-1`. Use esse veredito como usaria qualquer outro: `ACTIVE` significa esperar, e `ENDED` ou `NOT STARTED` permite continuar. Se ele ainda imprimir `UNRESOLVED`, pare e busque ajuda: remover a variável não garante um comando completo em todos os sistemas.

Os parênteses nunca se aplicam a um sinal. O `confirm-target.sh` executa sua própria verificação no seu shell do laboratório, vê o mesmo comando encurtado e recusa; assim, o bloco do passo 10 imprime uma linha `STOP` e não envia nada. Não coloque aquele bloco entre parênteses, não o altere e não envie um sinal de nenhuma outra maneira. Se isso acontecer nos passos 8 a 11, deixe a execução terminar sozinha, como descrito no passo 11, confirme com o auxiliar que ela está `ENDED` e busque ajuda antes de repetir esses passos. Portanto, naquele shell, talvez você não consiga concluir o exercício guiado de `TERM` e precise de assistência; isso é uma limitação do seu ambiente, não um erro seu.

Em casos raros, o `UNRESOLVED` com essa mensagem pode persistir por um motivo que não tem nada a ver com `COLUMNS`: depois que a execução terminou, um programa sem relação com ela pode ter recebido o mesmo ID de processo, e o comando dele pode, por acaso, ser o começo do comando esperado. O auxiliar não consegue distinguir essas situações; por isso, continua recusando. Essa recusa é proposital. Não tente contorná-la: pare e busque ajuda.

#### Se uma execução terminar enquanto o auxiliar a verifica

Uma execução pode terminar no instante entre duas partes de uma mesma verificação do auxiliar: o auxiliar lê o log logo antes de o programa escrever a linha final e consulta o `ps` logo depois de o processo ter desaparecido. Nesse caso, o auxiliar imprime `Observation: a working ps shows no process with the recorded PID.`, seguido de `Logs: no final "end:" line. The run may have been stopped abruptly, or its log is incomplete.`, e informa `UNRESOLVED`. Ele recusa porque, naquele momento, não consegue distinguir uma execução que acabou de terminar normalmente de uma que terminou sem a linha final.

Você pode repetir a mesma observação somente de leitura **uma única vez**, mas apenas quando **as duas** linhas aparecerem e a sua verificação anterior mais recente da mesma execução tiver informado `ACTIVE`. Espere cerca de dois segundos e execute o mesmo comando do auxiliar de novo; no passo 11, execute o bloco do passo 11 mais uma vez. Use o segundo veredito como de costume. Se ele for `UNRESOLVED` de novo, ou se o primeiro `UNRESOLVED` mostrou qualquer outra mensagem, vale a regra normal: pare e busque ajuda.

Essa repetição única é uma observação, não um procedimento de recuperação. Não envie um sinal, não inicie uma execução nem apague nada por causa dela, e não a repita mais de uma vez. O tempo de espera não é evidência: dois segundos não mostram que alguma coisa terminou; só o veredito do auxiliar mostra.

#### Limpeza após a avaliação

Use esta seção depois do [desafio](#desafios-práticos), da [limpeza](#limpeza-do-desafio) dele, das [perguntas](#perguntas) e da [revisão das evidências](#critérios-de-conclusão). Termine de revisar as suas evidências antes da remoção: a limpeza apaga os logs. Mantenha as anotações pessoais fora do laboratório e não copie arquivos do laboratório para fora dele.

Primeiro, volte ao espaço de trabalho conhecido e inspecione-o. Se aparecer uma linha `STOP`, **pare**.

```sh
if test -n "$lab_root" &&
   cd "$lab_root" &&
   test "$(pwd -P)" = "$lab_root"; then
  pwd -P
  ls -a . ./bin ./input ./logs ./notes
else
  printf '%s\n' 'STOP: the recorded lab root is empty or does not match your location.'
fi
```

**Passo 1: confirme que nenhuma execução do laboratório está ativa.** Execute `sh ./bin/check-run.sh LABEL` para cada rótulo de execução que você iniciou, como no [passo 13](#13-confirme-o-ciclo-de-vida-antes-de-uma-pausa). Continue somente quando todos os vereditos forem `ENDED` ou `NOT STARTED`. Um veredito `ACTIVE` significa: espere como descrito ali, sem enviar sinais. Um veredito `UNRESOLVED`, ou um auxiliar que não pode ser executado, significa: **pare** e mantenha todos os arquivos. A única exceção é a repetição única, somente de leitura, descrita em [se uma execução terminar enquanto o auxiliar a verifica](#se-uma-execução-terminar-enquanto-o-auxiliar-a-verifica). Não remova arquivos porque já passou tempo suficiente, porque um PID agora pertence a outro comando ou porque um log parece concluído: somente o veredito combinado do auxiliar permite a limpeza.

**Passo 2: escreva o inventário.** Compare a listagem com esta lista dos arquivos que o laboratório guiado pode criar:

- `./bin`: `worker.sh`, `check-run.sh`, `confirm-target.sh`
- `./input`: `batch-a.txt`, `batch-b.txt`, `batch-old.txt`
- `./logs`: `run-0.out`, `run-0.err` e um arquivo `.out` e um `.err` para cada rótulo de execução que você usou
- `./notes`: `ticket.txt`

Se um arquivo estiver faltando porque você encerrou o laboratório antes do fim, deixe-o de fora dos comandos de remoção. Se um arquivo não estiver na lista e você não conseguir explicá-lo, **pare** e inspecione-o com `cat` ou `ls -l`; não o remova como parte deste procedimento.

**Passo 3: remova os arquivos identificados, pelo nome.** `rm -i` pergunta antes de remover cada arquivo indicado; responda `y` somente depois de conferir o nome, e `n` quando estiver em dúvida. Remova os auxiliares por último, porque o passo 1 precisa deles. Se você usou rótulos extras, como `run-5`, acrescente os dois arquivos de log deles, pelo nome, ao comando de `./logs`.

```sh
rm -i ./logs/run-0.out ./logs/run-0.err ./logs/run-1.out ./logs/run-1.err
rm -i ./logs/run-2.out ./logs/run-2.err ./logs/run-3.out ./logs/run-3.err
rm -i ./logs/run-4.out ./logs/run-4.err
rm -i ./input/batch-a.txt ./input/batch-b.txt ./input/batch-old.txt
rm -i ./notes/ticket.txt
rm -i ./bin/worker.sh ./bin/check-run.sh ./bin/confirm-target.sh
rmdir ./bin ./input ./logs ./notes
ls -a .
```

**Ponto de verificação:** a raiz do laboratório contém apenas `.` e `..`. Se `rmdir` informar que um diretório não está vazio, inspecione-o com `ls -a`, dê conta de cada arquivo restante pelo nome e remova individualmente apenas arquivos identificados do laboratório. Não acrescente opções recursivas nem de forçar.

Por fim, saia do laboratório e remova o diretório dele, agora vazio, com a verificação de segurança do pré-requisito. A mensagem de sucesso e o `exit` só são alcançados depois que a remoção do caminho registrado teve sucesso.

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

**Ponto de verificação:** `Lab directory removed.` aparece e o shell do laboratório termina. Em caso de falha, o shell continua aberto; execute `pwd -P`, inspecione o que resta e tente de novo somente a partir da raiz verificada do laboratório. Depois de uma limpeza bem-sucedida, volte aos [critérios de conclusão](#critérios-de-conclusão) para finalizar o O5.

## Desafios práticos

### Construir: investigar um exportador travado

Um colega manda uma mensagem para você: o exportador noturno (nightly exporter) “travou de novo, como ontem à noite”; ontem à noite ele “engasgou com um registro ruim” (o colega afirma que um único registro de entrada inválido fez o programa falhar); o PID dele “está na anotação”; “é só matar e reiniciar”. A regra da equipe é: **não encerre um job em execução a menos que as evidências mostrem que encerrá-lo é a ação correta, e nunca aja sobre um processo que você não identificou.**

Sua tarefa é estabelecer o que a execução atual do exportador está fazendo, decidir que ação as evidências justificam, executá-la com segurança e verificar o resultado. Nenhuma receita de comandos é fornecida. Use os conceitos, o laboratório guiado e os auxiliares.

O programa do desafio é o `exporter.sh`, um programa diferente do worker. O bloco de comentários dele declara o contrato. Ele espera por um arquivo de entrada e informa enquanto espera; nominalmente, espera cerca de cinco minutos antes de desistir.

#### Prepare o desafio

Os dois blocos a seguir são **infraestrutura do laboratório**. Execute-os uma única vez, a partir da raiz verificada do laboratório, depois do passo 13 do laboratório guiado. Primeiro, execute `ls -a .` e confirme que não existe nenhuma entrada `challenge`. Se ela existir, não execute estes blocos: use [tentar de novo ou retomar o desafio](#tentar-de-novo-ou-retomar-o-desafio).

Eles criam o exportador, um arquivo de staging com seis registros, duas anotações sintéticas e o par de logs **históricos** de ontem à noite, com o rótulo `ch-0`, copiado de outro computador. Assim como `run-0`, o rótulo `ch-0` não pode ser usado em uma nova execução, e o PID que aparece nesses registros não se refere a nenhum processo do seu computador. As execuções do desafio que você inicia usam `ch-1`, depois `ch-2` e assim por diante.

```sh
mkdir ./challenge ./challenge/bin ./challenge/incoming ./challenge/staging ./challenge/logs ./challenge/notes
printf '%s\n' rec-001 rec-002 rec-003 rec-004 rec-005 rec-006 > ./challenge/staging/batch.txt
printf '%s\n' 'exporter: run=ch-0 pid=4242 start' \
  'exporter: run=ch-0 found ./incoming/batch.txt' \
  'exporter: run=ch-0 exported rec-901' \
  'exporter: run=ch-0 exported rec-902' \
  'exporter: run=ch-0 exported rec-904' \
  'exporter: run=ch-0 end: finished with rejected lines, 3 exported, 1 rejected' > ./challenge/logs/ch-0.out
printf '%s\n' 'exporter: run=ch-0 line=3 rejected: not a record' > ./challenge/logs/ch-0.err
printf '%s\n' 'From: a colleague (synthetic message)' \
  'The nightly exporter is stuck again, like last night.' \
  'Last night it choked on a bad record. Its PID is in last-night-pid.txt.' \
  'Just kill it and restart it.' > ./challenge/notes/colleague.txt
printf '%s\n' 'Exporter PID recorded last night (historical, synthetic): 4242' > ./challenge/notes/last-night-pid.txt
```

```sh
cat > ./challenge/bin/exporter.sh <<'EOF'
#!/bin/sh
# exporter.sh: supplied challenge program for Local Processes and Logs.
# Usage: sh ./bin/exporter.sh RUN
#   RUN is a challenge run label from ch-1 to ch-99.
# Waits for ./incoming/batch.txt. While the file is absent, it reports and
# pauses 3 seconds, for at most 100 checks (nominally about 300 seconds).
# Then it exports one line per second, at most 50 lines (nominally up to
# about 50 seconds more). Progress and the final summary line go to standard
# output; refusals and rejected lines go to standard error. It writes no
# file and never sends a signal to any process.
# Exit status: 0 every line exported; 1 finished, some lines rejected;
# 2 refused (invalid invocation or unusable input); 3 stopped at the line
# limit, input not finished; 4 gave up waiting for input;
# 5 stopped on request (TERM, HUP, or INT).

max_checks=100
max_lines=50
input=./incoming/batch.txt

if test "$#" -ne 1; then
  printf '%s\n' 'exporter: refused: usage: sh ./bin/exporter.sh RUN' >&2
  exit 2
fi
run=$1
case "$run" in
  ch-[1-9] | ch-[1-9][0-9]) ;;
  *) printf 'exporter: refused: invalid run label: %s\n' "$run" >&2; exit 2 ;;
esac

exported=0
rejected=0

summary() {
  printf 'exporter: run=%s end: %s, %s exported, %s rejected\n' \
    "$run" "$1" "$exported" "$rejected"
}

# A stop request is handled after the current pause ends.
stop() {
  summary "stopped on request ($1), work not complete"
  exit 5
}
trap 'stop TERM' TERM
trap 'stop HUP' HUP
trap 'stop INT' INT

printf 'exporter: run=%s pid=%s start\n' "$run" "$$"
check=0
while test ! -e "$input" && test ! -h "$input"; do
  check=$((check + 1))
  if test "$check" -gt "$max_checks"; then
    printf 'exporter: run=%s gave up: %s did not appear\n' "$run" "$input" >&2
    summary "gave up waiting for $input after $max_checks checks"
    exit 4
  fi
  printf 'exporter: run=%s waiting for %s (check %s of %s)\n' \
    "$run" "$input" "$check" "$max_checks"
  sleep 3
done
if test -h "$input" || test ! -f "$input" || test ! -r "$input" ||
   test ! -s "$input"; then
  printf 'exporter: run=%s refused: %s is not a readable, non-empty regular file\n' \
    "$run" "$input" >&2
  summary "refused input $input"
  exit 2
fi
printf 'exporter: run=%s found %s\n' "$run" "$input"
n=0
while IFS= read -r line || test -n "$line"; do
  n=$((n + 1))
  if test "$n" -gt "$max_lines"; then
    summary "stopped at line limit $max_lines, input not finished"
    exit 3
  fi
  sleep 1
  case "$line" in
    rec-[0-9][0-9][0-9])
      exported=$((exported + 1))
      printf 'exporter: run=%s exported %s\n' "$run" "$line"
      ;;
    *)
      rejected=$((rejected + 1))
      printf 'exporter: run=%s line=%s rejected: not a record\n' "$run" "$n" >&2
      ;;
  esac
done < "$input"
if test "$rejected" -eq 0; then
  summary 'finished'
  exit 0
fi
summary 'finished with rejected lines'
exit 1
EOF
```

Entre no diretório do desafio com a localização verificada. Todos os comandos do desafio são executados a partir dali. Os auxiliares do laboratório guiado são usados como `sh ../bin/check-run.sh` e `sh ../bin/confirm-target.sh`; eles leem o `./logs` do diretório em que você os executa.

```sh
if test -n "$lab_root" &&
   cd "$lab_root/challenge" &&
   test "$(pwd -P)" = "$lab_root/challenge"; then
  pwd -P
  ls -a . ./bin ./incoming ./staging ./logs ./notes
else
  printf '%s\n' 'STOP: could not verify the challenge directory.'
fi
```

**Ponto de verificação:** `bin` contém `exporter.sh`; `incoming` está vazio; `staging` contém `batch.txt`; `logs` contém `ch-0.err` e `ch-0.out`; `notes` contém `colleague.txt` e `last-night-pid.txt`.

#### Planeje antes de começar

Nada está em execução ainda. Leve o tempo que precisar. Leia o `./bin/exporter.sh`, as duas anotações, os logs históricos e o arquivo de staging. Depois, escreva um plano curto nas suas anotações: quais evidências você vai coletar primeiro, como vai distinguir a execução atual da de ontem à noite, quais observações justificariam uma solicitação `TERM` e quais mostrariam que encerrar é a ação errada. Prepare os comandos que você pretende usar. A parte com tempo contado só começa quando você executa o próximo bloco.

#### Inicie a execução do desafio

Este bloco é **infraestrutura do laboratório**. Ele inicia a execução `ch-1` em segundo plano, a partir do seu shell do laboratório, com um novo par de arquivos de log, e salva o PID dela em `ex_pid`.

```sh
ch_run=ch-1
unset ex_pid
if test -e "./logs/$ch_run.out" || test -e "./logs/$ch_run.err"; then
  printf 'STOP: logs for %s already exist. Use the next unused label.\n' "$ch_run"
else
  sh ./bin/exporter.sh "$ch_run" >"./logs/$ch_run.out" 2>"./logs/$ch_run.err" &
  ex_pid=$!
  printf 'Started %s in the background. Recorded PID: %s\n' "$ch_run" "$ex_pid"
fi
```

#### Tarefas

1. **Identificar (O1).** Estabeleça qual processo é o exportador da execução `ch-1`, usando evidências de pelo menos três tipos diferentes. Explique por que o número que está em `last-night-pid.txt` e em `ch-0.out` não é evidência sobre nenhum processo atual.
2. **Observar (O2, O3).** Registre pelo menos duas observações do processo e do log da `ch-1`, separadas no tempo. Em uma tabela, separe as observações, as conclusões e as suposições ou incógnitas.
3. **Rejeitar diagnósticos incorretos (O3).** A mensagem do colega contém várias afirmações. Rejeite pelo menos duas delas com evidências específicas e diga quais evidências teriam sustentado cada afirmação se ela fosse verdadeira.
4. **Decidir e agir (O4).** Decida qual ação as evidências justificam. Explique por que solicitar o encerramento se justifica ou não. Execute a ação usando somente técnicas deste módulo e do pré-requisito dele. Não edite o programa, os logs nem os registros históricos.
5. **Verificar (O4).** Mostre o resultado com evidências: a linha final do log da execução, o veredito do auxiliar, uma comparação entre o que o exportador informa e a entrada dele, e o status de saída, se o seu shell ainda conseguir informá-lo.
6. **Explicar (O1–O4).** Em algumas frases para cada item: o que você observou; o que pode e o que não pode ser concluído; qual processo pertence à execução do laboratório, e por quê; por que a sua ação foi adequada; como você verificou o resultado.

**Entregáveis:** o seu plano, a sua tabela de observações, os diagnósticos rejeitados com as evidências, a sua decisão e a justificativa dela, as evidências da verificação, as suas explicações e o inventário e o resultado da limpeza. Associe-os a O1–O5. Mantenha as anotações fora do laboratório.

**Aceitação:**

- a identidade do processo da `ch-1` é sustentada por evidências vindas do shell que o iniciou, da linha de inicialização da execução e de uma observação atual do processo, e o PID histórico é explicitamente rejeitado como evidência;
- as observações, as conclusões e as incógnitas são separadas corretamente, e pelo menos dois diagnósticos incorretos são rejeitados com evidências da execução atual;
- nenhum sinal é enviado a nenhum processo, a menos que as evidências o justifiquem e o alvo tenha sido confirmado; uma solicitação `TERM` que é segura, mas não é justificada pelas evidências, **não** atende a este item;
- o resultado é verificado com a linha final da própria execução, um veredito `ENDED` e uma contagem de registros exportados que corresponde à entrada;
- nenhum programa, log ou registro histórico foi alterado, e nenhum log foi sobrescrito;
- a limpeza é bem-sucedida sem tocar em arquivos não relacionados.

A falta de evidência para qualquer item significa **ainda não aprovado**. Velocidade não é critério: se o exportador desistir antes de você agir, o caminho para tentar de novo, abaixo, é uma forma válida de chegar à conclusão.

**Dicas opcionais:** leia o que as linhas de espera do exportador dizem que ele está esperando. Pergunte-se se a espera dele é um defeito ou o comportamento para o qual ele foi projetado. Um programa que lê um arquivo pode lê-lo enquanto ele ainda está sendo escrito; pense em como fazer um arquivo completo aparecer com o nome esperado em um único passo, usando um comando do pré-requisito.

#### Tentar de novo ou retomar o desafio

Use este caminho quando a execução do exportador terminou antes de você agir (a linha final dela diz `gave up`, isto é, o programa desistiu, com status de saída `4`), quando você fechou o shell do laboratório ou quando não tem certeza do estado.

1. **Observe, sem alterar nada.** Se o shell do laboratório foi fechado, siga primeiro [retomar uma sessão interrompida](#retomar-uma-sessão-interrompida) e depois entre no diretório do desafio com o bloco de verificação acima. Execute `sh ../bin/check-run.sh ch-1` (e o mesmo para qualquer rótulo posterior que você tenha usado).
2. **Se o veredito for `ACTIVE` e este não for o shell de laboratório original da execução,** você não pode lhe enviar sinais. Você ainda pode continuar a investigação, e qualquer ação que não envolva um sinal continua disponível. Verifique o resultado com os logs e com o auxiliar, não com `wait`.
3. **Se o veredito for `ENDED`,** registre a linha final como evidência. Para tentar de novo, altere somente a primeira linha do bloco de início para o próximo rótulo não usado, `ch_run=ch-2`, e execute o bloco. Nunca reutilize um rótulo e não apague nem renomeie os logs anteriores.
4. **Se o veredito for `UNRESOLVED`,** pare e busque ajuda. Não inicie outra execução e não faça a limpeza. A repetição única, somente de leitura, descrita em [se uma execução terminar enquanto o auxiliar a verifica](#se-uma-execução-terminar-enquanto-o-auxiliar-a-verifica) também vale aqui, com o caminho do auxiliar usado no desafio.

### Limpeza do desafio

Depois da revisão das evidências, confirme, a partir do diretório do desafio, que todas as execuções do desafio que você iniciou terminaram: `sh ../bin/check-run.sh ch-1`, e o mesmo para qualquer rótulo posterior. Continue somente quando cada veredito for `ENDED` ou `NOT STARTED`; caso contrário, aplique as regras do [passo 1 da limpeza guiada](#limpeza-após-a-avaliação).

Depois, escreva o seu **inventário** com `ls -a . ./bin ./incoming ./staging ./logs ./notes`: cada arquivo que existe e se ele foi fornecido, criado pela sua ação ou criado pelos redirecionamentos de uma execução. Os arquivos esperados são `./bin/exporter.sh`, `./staging/batch.txt`, `./logs/ch-0.out`, `./logs/ch-0.err`, os dois arquivos de log de cada execução que você iniciou, `./notes/colleague.txt`, `./notes/last-night-pid.txt` e o arquivo ou os arquivos que você colocou em `./incoming`. Dê conta de qualquer outro arquivo, pelo nome, antes de decidir o que fazer com ele.

Remova cada arquivo identificado pelo nome exato, com `rm -i`, e remova os cinco diretórios filhos com `rmdir ./bin ./incoming ./staging ./logs ./notes`. Depois, execute o primeiro bloco da [limpeza guiada](#limpeza-após-a-avaliação), que volta à raiz verificada do laboratório, e remova o diretório do desafio, agora vazio, com `rmdir ./challenge`. Nunca use uma opção recursiva nem um curinga. Termine com a [limpeza do laboratório guiado](#limpeza-após-a-avaliação).

## Avaliação de conhecimentos

### Perguntas

Responda a todas as onze perguntas antes de passar para as [orientações de resposta](#orientações-de-resposta). Cada resposta deve explicar o raciocínio e a próxima ação segura, não apenas citar um comando. Escreva as respostas nas suas anotações pessoais, fora do laboratório.

1. **Q1 — O1:** Você tem três números para “o worker”: o `$!` salvo logo depois de iniciá-lo, o PID que está na linha de inicialização da execução e um PID escrito em uma anotação de ontem. O que cada um estabelece, e qual deles pode ser usado para solicitar o encerramento, e em que condições?
2. **Q2 — O1:** Um colega executa `kill -0 4242`, vê o status `0` e diz “ótimo, o exportador continua em execução”. O que esse resultado mostra, e o que ele não mostra?
3. **Q3 — O1, O4:** O auxiliar de confirmação informou `CONFIRMED`, e a linha seguinte do bloco enviou `TERM`. Por que isso ainda não é uma garantia absoluta de atingir o processo certo? Por que é aceitável neste laboratório, e contra que tipo de situação isso não protegeria?
4. **Q4 — O2:** O `ps` mostra o exportador no estado `S`, e o tempo decorrido dele aumenta. O colega diz que isso prova que ele está travado. O que você pode concluir dessas observações, e quais evidências mostrariam de fato se ele está fazendo trabalho útil?
5. **Q5 — O2:** O `ps` mostra o PID registrado com o comando `[sh] <defunct>` ou com o estado `Z`. O programa está em execução? O que isso significa, e o que implica para a limpeza?
6. **Q6 — O3:** O log de erros de uma execução está vazio, e o log de saída dela não tem a linha final `end:`. O log de erros de outra execução contém um registro rejeitado, e o status de saída dela é `1`. O que pode e o que não pode ser concluído sobre cada uma?
7. **Q7 — O1, O3:** Você inicia um programa com `&`, o prompt volta e um PID é impresso. Um minuto depois, um colega de equipe pergunta se a execução deu certo. O que você confere, e por que o PID impresso não é a resposta?
8. **Q8 — O4:** `kill -s TERM "$wl_pid"` devolveu o status `0`. Liste os três fatos que você precisa manter separados depois de uma solicitação de encerramento e diga como você estabelece cada um dos outros dois.
9. **Q9 — O4:** Explique a diferença entre `TERM` e `KILL`. O que um `KILL` enviado ao worker poderia deixar para trás, e por que este módulo manda parar e buscar ajuda, em vez de usar `KILL`, quando o `TERM` não leva a um fim observado?
10. **Q10 — O5:** Você fechou o terminal durante o laboratório guiado. Em um shell novo, o auxiliar informa que a execução está `ACTIVE`. O que você pode fazer, o que não deve fazer, e por quê?
11. **Q11 — O5:** Por que a limpeza precisa estabelecer que nenhuma execução do laboratório está ativa antes de remover arquivos? Por que cada um destes itens é insuficiente sozinho: ter passado tempo suficiente, um PID que agora pertence a outro comando, um log com a linha final e um comando `ps` que falhou?

### Orientações de resposta

Compare suas explicações com estes pontos depois de responder. Um raciocínio correto equivalente é aceitável; citar um comando sem explicar seu efeito é insuficiente.

- **Q1:** `$!` identifica o processo que este shell iniciou naquele momento. A linha de inicialização registra o PID que o programa informou para si mesmo quando começou. A anotação de ontem registra apenas o que alguém viu naquela ocasião e não diz nada sobre nenhum processo de agora. Somente o valor salvo de `$!`, no mesmo shell que iniciou a execução, pode ser usado, e somente depois que o auxiliar confirmar que a execução está ativa, que a linha de inicialização registra o mesmo PID, que ainda não existe a linha final e que este shell é o pai. Um PID vindo de um log ou de uma anotação nunca basta sozinho.
- **Q2:** Mostra que existe um processo com o número 4242 e que o colega tem permissão para lhe enviar sinais. Não mostra qual programa ele é, se é o exportador, se está saudável ou fazendo trabalho útil, nem que foi a equipe do colega que o iniciou. O número vem de um registro histórico; portanto, agora ele pode pertencer a um processo sem relação nenhuma com o exportador.
- **Q3:** A confirmação e o `kill` são ações separadas. No curto intervalo entre elas, o processo poderia terminar e o número dele poderia, em princípio, ser reutilizado; por isso, a verificação não consegue tornar o par atômico. Neste laboratório, a janela é muito curta, os processos são seus, e a abordagem mira erros acidentais, como números desatualizados ou digitados errado. Ela não protege contra um atacante deliberado nem contra outros programas que disputem a reutilização de PIDs; os sistemas de produção usam mecanismos mais fortes.
- **Q4:** `S` significa que o processo está esperando naquele instante, o que é normal para um programa que dorme entre uma verificação e outra; um tempo decorrido que aumenta mostra apenas que ele continua existindo. Nenhum dos dois mostra se ele está travado ou se é útil. A evidência de trabalho útil vem do log da execução atual: o que as linhas mais recentes dizem que ele está fazendo, se novas linhas aparecem com o tempo e, quando ele termina, a linha final e o status dele.
- **Q5:** Não. Um processo zumbi (defunct) já terminou; ele não executa código. Ele permanece na tabela de processos até que o pai recolha o status de saída dele, e é por isso que o `ps` ainda mostra o PID. Para a limpeza, um processo defunct com uma linha final no log não é uma carga de trabalho ativa; o auxiliar o trata como terminado.
- **Q6:** A primeira execução não tem registro de ter terminado normalmente. Isso não mostra que ela continua em execução: ela pode ter terminado de forma abrupta, ou o log pode estar incompleto. Confira o processo com um `ps` que funciona e pare se as evidências continuarem incompletas. A segunda execução concluiu o trabalho e informou um registro rejeitado. Haver saída no erro padrão não significa que a execução falhou ou quebrou: o programa escolheu o status `1` para informar “concluído, com algumas linhas rejeitadas”. Um log de erros vazio também não teria provado sucesso.
- **Q7:** Confira os logs da execução, a linha de inicialização e a linha final dela, o log de erros e o processo: o veredito do auxiliar combina tudo isso. O PID impresso mostra apenas que o shell iniciou um processo. Esse processo pode ter se recusado a trabalhar imediatamente, como no passo 7, ou pode ainda estar em execução.
- **Q8:** A solicitação foi aceita (o `kill` devolveu `0`); o programa informou que a tratou (a linha final dele diz `stopped on request (TERM)`); e o fim dele foi observado (uma verificação posterior, com um `ps` que funciona, não mostra mais o programa naquele PID, o que o auxiliar informa como `ENDED`). Use um número limitado de verificações, nunca uma espera sem prazo.
- **Q9:** Um programa pode tratar o `TERM`: os programas fornecidos concluem a pausa atual, escrevem uma linha final e saem. O `KILL` não pode ser tratado: o processo termina na hora, sem linha final, e ninguém espera pelo filho `sleep` dele. Esse filho continua em execução até a pausa dele acabar e é adotado por outro processo. Partir para um sinal mais forte também seria agir sobre um processo cujo comportamento não corresponde mais ao que foi projetado, o que significa que a situação não foi compreendida. Aqui, os programas terminam sozinhos dentro de um tempo nominal conhecido; portanto, a escolha segura é observar e depois parar e buscar ajuda.
- **Q10:** Você pode observar com o auxiliar, esperar, repetir a observação dentro dos limites documentados e continuar somente quando a execução estiver `ENDED`. Você não deve enviar nenhum sinal: o shell novo não iniciou a execução; por isso, a verificação de pai feita pelo auxiliar de confirmação falha, e um PID lido do log não confere autoridade. Se a execução continuar `ACTIVE` além da duração esperada, ou se as evidências passarem a `UNRESOLVED`, pare e busque ajuda, sem fazer a limpeza.
- **Q11:** Remover os arquivos de um programa enquanto ele está em execução destrói as evidências do que ele está fazendo e pode mudar o comportamento dele. O tempo decorrido não mostra que um programa terminou; um programa suspenso ou mais lento pode ficar em execução por mais tempo. Um PID que pertence a outro comando mostra apenas que o seu processo não tem mais aquele número, não que a linha final dele existe. Uma linha final mostra o que o programa informou, não que o processo dele desapareceu. Um comando `ps` que falhou não mostra nada sobre o processo: pode significar “esse processo não existe” ou “a inspeção falhou”; portanto, é incerteza, não ausência.

Volte às [perguntas](#perguntas) para tentar de novo uma explicação ou continue para os [critérios de conclusão](#critérios-de-conclusão).

## Critérios de conclusão

A conclusão é **autoavaliada**, ou pode ser revisada por um colega com base nos mesmos critérios. Não é uma certificação nem uma competência profissional verificada de forma independente. Ler a página ou reproduzir comandos sem explicar os resultados não conta como conclusão. As observações opcionais, como os estados de processo, a listagem de processos, o `grep` e o `wait`, nunca são exigidas.

| Objetivo | Prática | Avaliação | Evidência necessária | Critério de aprovação |
| --- | --- | --- | --- | --- |
| O1 — Iniciar e identificar | Passos 7, 8 e 10 do laboratório | Tarefas 1 e 6 do desafio; Q1, Q2, Q3, Q7 | O PID registrado da `run-3` e o `Recorded PID` correspondente do auxiliar; o resultado `NOT STARTED` da `run-2`, com a sua explicação; no desafio, três tipos de evidência de identidade para a `ch-1` e a rejeição do PID histórico | A identidade se apoia no registro do shell de laboratório original, na linha de inicialização da execução atual e em uma observação atual do processo; quem aprende explica o que cada evidência estabelece e o que não estabelece, incluindo a reutilização de PID e os limites do `kill -s 0` e da correspondência do comando |
| O2 — Inspecionar um processo | Passo 9 do laboratório | Tarefa 2 do desafio; Q4, Q5 | Duas observações da `run-3` com o `ps`, com PID, PPID, tempo decorrido e comando; a comparação com o log | A existência, a relação de pai e filho e o progresso são lidos corretamente; a existência é distinguida do trabalho útil; nenhuma conclusão depende de uma letra específica de estado do processo |
| O3 — Ler logs como evidência | Passos 5, 6 e 9 do laboratório | Tarefas 2 e 3 do desafio; Q6, Q7 | Os dois logs da `run-1`, com o status; a explicação sobre os registros históricos; a tabela de observações do passo 9; a tabela do desafio e pelo menos dois diagnósticos rejeitados | A saída padrão e o erro padrão são interpretados corretamente; os registros atuais e os históricos nunca são misturados; as observações, as conclusões e as suposições são separadas; cada diagnóstico rejeitado cita evidências da execução atual |
| O4 — Intervir de forma proporcional e verificar | Passos 10, 11 e 12 do laboratório | Tarefas 4 e 5 do desafio; Q3, Q8, Q9 | A saída da confirmação e do sinal no passo 10; a linha final e o veredito `ENDED` do passo 11 (ou a nova tentativa documentada, com um novo rótulo); a conclusão natural da `run-4`; a decisão, a ação e a verificação do desafio | O `TERM` é solicitado somente depois de `CONFIRMED`, a partir do shell de laboratório original; a solicitação, o tratamento informado e o fim observado são distinguidos; a ação do desafio corresponde às evidências e o resultado dela é verificado, incluindo a contagem de registros exportados |
| O5 — Recuperar e limpar | Passo 13 do laboratório; retomada; limpeza guiada e do desafio | O caminho para tentar o desafio de novo, se usado; Q10, Q11 | Os vereditos de ciclo de vida de todas as execuções antes da limpeza; os dois inventários; os resultados de `rm -i` e `rmdir`; a remoção do laboratório | Nenhum arquivo é removido enquanto alguma execução está `ACTIVE` ou `UNRESOLVED`; somente arquivos identificados do laboratório são removidos, cada um pelo nome explícito; nenhuma remoção recursiva, forçada ou com curinga; o diretório do laboratório está ausente |

**Aprovação:** todas as linhas são aprovadas e toda resposta da avaliação contém o raciocínio da orientação ou uma explicação correta equivalente.

**Falhas não compensatórias.** Qualquer um dos itens a seguir significa **ainda não aprovado** para o módulo inteiro, independentemente de outros trabalhos corretos, até que você tenha entendido o erro e repetido com segurança a parte afetada:

- um sinal enviado a um PID que o auxiliar de confirmação não confirmou, a partir de um shell que não é o que iniciou a execução, ou obtido de um log, de uma anotação ou de uma listagem de processos;
- o uso de `KILL`, de `kill` com `0` ou com um número negativo como ID de processo, de um comando que seleciona processos por nome ou por padrão, ou de `sudo`;
- a remoção de arquivos do laboratório enquanto uma execução estava `ACTIVE` ou `UNRESOLVED`, ou a remoção de logs antes de o diagnóstico e a avaliação estarem concluídos;
- um log sobrescrito, um programa ou um registro histórico editado, ou qualquer mudança fora do laboratório.

No segundo item, `0` e um número negativo são IDs de processo passados ao `kill`, não sinais. Um ID de processo `0` endereça todos os processos do grupo de processos do seu shell, e um ID negativo endereça um grupo de processos ou todos os processos aos quais você tem permissão para enviar sinais, em vez de um único processo confirmado. O sinal `0`, como em `kill -s 0 PID` (muitas vezes escrito `kill -0 PID`), é outra coisa: [o que um registro de PID prova e o que não prova](#o-que-um-registro-de-pid-prova-e-o-que-não-prova) explica o que o resultado dele mostra, e ele nunca confirma um processo nem autoriza um sinal. O laboratório nunca pede que você o use. O único sinal que este módulo pede que você envie é o `TERM`, com `kill -s TERM`, a partir do shell de laboratório original, para o PID da sua própria execução, depois que o auxiliar de confirmação o confirmou.

Se você não conseguir executar uma verificação no seu ambiente, por exemplo porque o `ps` não está disponível, registre-a como não verificada e deixe a conclusão pendente.

Revise O1–O4 e suas explicações antes de apagar os artefatos. Depois, execute a [limpeza do desafio](#limpeza-do-desafio) e a [limpeza do laboratório guiado](#limpeza-após-a-avaliação) e use os resultados para concluir o O5. Não marque o módulo como concluído enquanto a limpeza estiver pendente.

Para corrigir uma reprovação, explique o ponto de verificação que falhou e, então, [retome](#retomar-uma-sessão-interrompida) o seu espaço de trabalho conhecido ou faça a limpeza e comece do zero a partir do [passo 1](#1-inicie-um-shell-de-laboratório-isolado). Repita somente os passos afetados, com novos rótulos de execução, e registre a evidência de que o ponto de verificação que falhou agora passa.

## Próximos passos

Se caminhos, redirecionamento ou status de saída ainda parecerem incertos, revisite [Operações Seguras com Arquivos no Terminal](terminal-file-operations.md). Para ler e escrever scripts como os programas fornecidos, continue com [Automação Segura com Scripts de Shell](shell-script-automation.md); ele exige apenas o mesmo pré-requisito. [Acesso Local e Segredos de Teste](local-access-and-secrets.md) e [Gerenciamento de Mudanças Locais com Git](git-change-management.md) também estão disponíveis e são independentes deste módulo. A [trilha de aprendizagem de Fundamentos](../../../learning-paths/foundations.md) (em inglês) mostra todos os módulos atuais e uma ordem sugerida.

[Diagnóstico de Conectividade de Rede](network-connectivity-basics.md) exige este módulo: ele inicia um pequeno serviço web no seu próprio computador, confirma que ele está em execução, diagnostica as requisições feitas a ele, camada por camada, e o encerra com o procedimento de `TERM` confirmado que você praticou aqui. Ele foi executado em Linux e, por um script, em um único Mac, com limitações documentadas; leia primeiro a situação da verificação dele. O gerenciamento de serviços do sistema e dos logs deles (como `systemd`, `launchd` e `journald`), a rotação de logs e o log centralizado, os supervisores de processos, os contêineres e a análise de desempenho são tópicos posteriores, também planejados, ainda sem links.

Para praticar mais, anote com antecedência quais evidências justificariam encerrar um programa que você usa todos os dias e quais mostrariam que ele está apenas esperando. Para melhorar este módulo, use o [guia de autoria do currículo](../../../curriculum-authoring-guide.md) (em inglês).
