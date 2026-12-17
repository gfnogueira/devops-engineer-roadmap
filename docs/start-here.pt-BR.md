# Comece aqui

> **Rascunho de tradução, pendente de revisão humana.** Este texto foi preparado com auxílio de IA como versão em português do Brasil de [Start Here](start-here.md) e ainda não foi revisado nem aprovado por uma pessoa. Se houver diferença, vale a versão em inglês, que é a oficial.

Boas-vindas. Este guia ajuda você a dar os primeiros passos no DevOps Engineer Roadmap. Ele pressupõe que você já usa bem um computador, mas não que já tenha usado um terminal. A leitura leva poucos minutos, e depois você vai direto para a primeira atividade.

English: [Start Here](start-here.md).

## O que você vai fazer primeiro

Você começa por um módulo, [Operações Seguras com Arquivos no Terminal](locales/pt-BR/modules/terminal-file-operations.md). Nele, você usa um terminal para criar uma pequena pasta de prática, copiar e organizar alguns arquivos fictícios, lidar com um erro proposital e, no fim, limpar tudo. Nada do que você faz ali mexe nos seus arquivos reais.

## Por que as habilidades de terminal importam

A maioria dos servidores, das ferramentas de automação e dos serviços de nuvem é controlada por comandos digitados, e não por cliques. O terminal é rápido e preciso. Como ele faz exatamente o que você digita, trabalhar com cuidado faz toda a diferença. O primeiro módulo ensina um hábito que você vai usar sempre: **saiba onde você está, preveja o que o comando vai fazer, execute-o e confira o resultado.**

## O que você precisa

- Um computador com Linux ou macOS e um terminal. Os laboratórios foram escritos para os dois, mas só foram executados em Linux, em uma única configuração de referência: Ubuntu 24.04 em um contêiner descartável, com `dash` como `/bin/sh` e as versões GNU dos utilitários padrão. O macOS não foi testado. WSL e Windows nativo não são suportados nesta versão beta.
- Uma conta de usuário comum. Você não precisa de acesso de administrador e não deve usá-lo nestes exercícios.
- Uma pasta pessoal em que você possa criar e salvar arquivos, como o seu diretório pessoal (home).
- Nenhuma conta de nuvem, nenhum software pago e nenhuma senha ou chave real. Todos os dados dos exercícios são fictícios.
- A mesma paciência que você teria com qualquer habilidade nova. O tempo necessário varia de pessoa para pessoa, então siga no seu ritmo.

### Ferramentas que cada módulo usa

Todos os módulos executam comandos em um shell que segue o padrão POSIX (`/bin/sh`) e usam utilitários padrão que o Linux e o macOS normalmente já incluem, como `ls`, `cp`, `mv`, `rm`, `cat`, `printf` e `test`. Alguns módulos precisam de mais. Cada módulo lista as ferramentas exatas na seção **Pré-requisitos** (**Prerequisites**, nos módulos em inglês); esta tabela é um resumo.

| Módulo | Também precisa de | Versões |
| --- | --- | --- |
| Operações Seguras com Arquivos no Terminal | Nada mais | — |
| Acesso Local e Segredos de Teste | `id`, `chmod`, `grep` | — |
| Gerenciamento de Mudanças Locais com Git | **Git**, além de `find`, `sed`, `grep` | É necessário o Git 2.32.0 ou posterior, e o laboratório verifica isso. Somente o Git 2.43.0 foi executado com o módulo. |
| Safe Shell Script Automation | Um **editor de texto puro** à sua escolha, além de `chmod`, `od` | Qualquer editor de texto puro serve; um processador de texto, como o Word, não é adequado. |
| Local Processes and Logs | `ps`, `kill`, `head`, `tail`, `sleep` | O laboratório verifica o `ps`. O `grep` é usado apenas em passos opcionais. |
| Network Connectivity Diagnosis | **Python 3** e **curl**, além de `ps`, `kill`, `head`, `tail`, `sleep` | O servidor do laboratório recusa versões do Python anteriores à 3.8; a referência pretendida é Python 3.12 ou posterior e curl 8. Somente o Python 3.12.3 e o curl 8.5.0 foram executados com o módulo. `ss` ou `lsof` aparecem apenas em uma observação opcional. |

Uma versão mínima vem dos recursos que o laboratório usa; ela não é uma garantia testada. Outras versões e outros sistemas não foram testados, então trate uma diferença inesperada como motivo para parar.

### Os laboratórios não instalam nada

Nenhum laboratório instala software, e nenhum passo de laboratório pede que você instale ou atualize software nem que altere a configuração do seu computador. Alguns passos trazem configurações que valem somente dentro do laboratório, como as configurações do Git locais do repositório e as variáveis do shell do laboratório em Gerenciamento de Mudanças Locais com Git; elas fazem parte do laboratório. Configurações globais ou do sistema, e qualquer outra coisa fora do laboratório, nunca são alteradas como passo de um laboratório. Vários módulos verificam as ferramentas antes que algo dependa delas. Se uma ferramenta necessária estiver ausente ou for antiga demais:

1. Pare nessa verificação. Não continue o laboratório.
2. Instalar ou atualizar a ferramenta é uma decisão à parte sobre o seu próprio computador, tomada fora do curso, com as orientações do seu sistema operacional ou da sua organização. O curso não fornece comandos de instalação e nunca precisa de `sudo` nem de acesso de administrador.
3. Se mais tarde você preparar por conta própria um ambiente adequado, volte e recomece o laboratório desse módulo desde o primeiro passo, para que as verificações sejam executadas de novo antes de qualquer outra coisa. O módulo explica como.

Instalar ou alterar software como passo de um laboratório, por exemplo para passar por uma verificação que fez você parar, é outra coisa: isso nunca faz parte de um laboratório e, em Network Connectivity Diagnosis, significa que você ainda não foi aprovado no módulo.

## Abra um terminal

**macOS:** pressione Command + Espaço para abrir o Spotlight, digite `Terminal` e pressione Return. Você também pode abrir o Finder, depois Aplicativos, depois Utilitários e, por fim, Terminal.

**Linux:** os detalhes dependem da sua distribuição. Procure um aplicativo chamado "Terminal" (ou "Console") no menu de aplicativos, ou tente o atalho Ctrl + Alt + T, que funciona em muitos ambientes de desktop.

Uma janela se abre com uma linha de texto, à espera do que você vai digitar. Essa linha é o **prompt**.

## Como é um prompt

O prompt indica que o shell está pronto para receber um comando. Ele varia de computador para computador, mas muitas vezes termina em `$` ou `%`. Esta é **apenas uma ilustração, não um passo de laboratório**, e os nomes são inventados:

```text
learner@laptop:~$ pwd
/home/learner
```

Na ilustração, `learner@laptop:~$` é o prompt. Você digitaria somente `pwd` e pressionaria Enter. A linha seguinte, `/home/learner`, é a **saída**: a resposta do computador.

## Comandos, prompts e saída

- **Não digite o símbolo do prompt.** Quando este curso mostra um comando, ele omite o `$`. Digite ou cole apenas o comando.
- **Os comandos aparecem em blocos de código.** A saída, quando aparece, costuma ser descrita no texto ou em um "Ponto de verificação" abaixo do bloco. A sua saída pode diferir em detalhes, como os nomes das suas pastas.
- **Digite exatamente o que vê.** Espaços, aspas e letras maiúsculas importam.

### Como inserir um bloco de código

Um bloco de código contém um comando ou vários. A maioria das linhas é de **comandos independentes**: cada um está completo na própria linha. Alguns comandos ocupam várias linhas e só estão completos na última. Este curso os chama de **comandos compostos**. Por exemplo:

- uma verificação que começa com `if` e termina com `fi`, ou que começa com `case` e termina com `esac`;
- uma linha que termina com `&&`, `||` ou `|` e continua na linha seguinte;
- uma linha que tem uma barra invertida (`\`) como último caractere, o que une a linha seguinte ao mesmo comando;
- um **here-document**, que começa com uma linha como `cat > ./bin/NAME <<'EOF'` e termina com uma linha que contém apenas `EOF`. Ele grava as linhas intermediárias em um arquivo, exatamente como mostradas.

Trabalhe em um módulo assim:

1. **Execute os blocos na ordem em que o módulo os apresenta**, um bloco por vez. Nunca cole vários blocos, nem uma lição inteira, de uma só vez: alguns comandos falham de propósito e alguns fazem uma pergunta que você precisa responder.
2. **Insira um comando composto como uma unidade completa**, da primeira à última linha. Cole todas as linhas juntas, ou digite todas, antes de esperar qualquer resultado.
3. **Responda às perguntas uma por vez.** Quando um bloco de comandos independentes contiver um que faz uma pergunta, como `rm -i`, execute esses comandos uma linha por vez e responda a cada pergunta antes de inserir a linha seguinte. Para confirmar, digite `y` (de *yes*, sim) e pressione Enter; para recusar, digite `n` e pressione Enter. Use `y` mesmo que o seu sistema esteja em português: qualquer outra resposta, como `s` ou apenas Enter, pode manter o arquivo sem avisar. Caso contrário, a próxima linha colada pode ser lida como a sua resposta. Uma pergunta feita dentro de um comando composto, como uma confirmação digitada, só aparece depois que você inseriu a unidade inteira.
4. **Inspecione o resultado antes de continuar.** Compare-o com o ponto de verificação depois do bloco (veja a próxima seção).

Enquanto um comando composto está incompleto, o shell mostra um **prompt de continuação** no início de cada nova linha, muitas vezes `>`, em vez do prompt habitual. Isso significa que o shell está esperando o restante do comando. O prompt de continuação não faz parte do comando: nunca o digite. Se ele aparecer quando você esperava que o comando estivesse completo, falta alguma coisa, muitas vezes uma aspa de fechamento. Nada do comando incompleto foi executado ainda, embora comandos anteriores do mesmo bloco possam ter sido. Pressione Ctrl+C para descartar o comando incompleto e, depois, confira o bloco e o estado atual antes de inserir qualquer coisa de novo.

## Pontos de verificação

Depois da maioria dos passos, o módulo traz um **Ponto de verificação** (**Checkpoint**, nos módulos em inglês): uma descrição curta do que você deve ver. Compare com o que aconteceu. Se corresponder, continue. Se não corresponder, não siga adiante torcendo para que não faça diferença; pare e descubra primeiro o motivo, como explica a próxima seção.

## O que significa STOP

Esta seção explica, para o curso inteiro, o que fazer quando um resultado não é o que o módulo descreve. Cada módulo repete as regras importantes no ponto em que você precisa delas e acrescenta regras próprias, por exemplo sobre qual diretório, repositório, processo ou endereço pertence ao seu laboratório, a qual processo você pode enviar um sinal e quando a limpeza é permitida. Essas instruções locais sempre valem. Este resumo não as substitui.

Cinco situações podem parecer iguais, mas significam coisas diferentes:

- **Uma falha esperada** faz parte do exercício. O módulo a anuncia com antecedência, geralmente com o rótulo **Falha intencional esperada** (**Expected intentional failure**, nos módulos em inglês) ou em um ponto de verificação, muitas vezes para mostrar uma proteção funcionando. Ela só conta como esperada se corresponder à descrição: o mesmo comando, o tipo de falha descrito e o estado que o ponto de verificação descreve. Uma falha esperada não é, por si só, permissão para continuar. Continue somente quando o ponto de verificação e as evidências dele corresponderem.
- **Uma falha inesperada** é qualquer falha que o módulo não anunciou, ou uma falha anunciada que se apresenta de outra forma, por exemplo com um erro diferente ou com um arquivo que mudou quando não deveria. Trate-a como uma instrução para parar.
- **Uma linha `STOP` impressa** vem de uma verificação de segurança dentro de um bloco do laboratório: uma condição exigida pelo bloco não foi atendida, então o bloco deixou de executar as ações que dependiam dela.
- **Uma instrução para parar** no texto de um módulo vale quando o seu resultado não corresponde à descrição, quando aparece uma linha `STOP` ou quando você vê um caminho, um arquivo ou um processo que não reconhece.
- **Evidência ausente ou contraditória**, por exemplo um ponto de verificação que você não consegue comparar porque falta uma saída, ou duas observações que discordam entre si, também é motivo para parar. Não escolha a observação que lhe convém. Quando uma condição de segurança depende de evidência, como a prova de que um diretório ou um processo é seu, a falta de evidência significa que a condição não foi atendida.

**Parar** significa:

1. Não siga além do passo afetado. Com exceção da inspeção somente de leitura do item 4, não execute mais nenhum comando do módulo, nem nesse passo nem em qualquer passo posterior, até que as condições documentadas para continuar sejam atendidas, como explica o item 5. Não tente forçar um comando a funcionar.
2. Não repita um bloco que falhou esperando um resultado diferente. Repetir um bloco só é seguro onde as instruções de recuperação do módulo dizem que é.
3. Não apague, mova nem sobrescreva nada para fazer um passo dar certo. Se você não tem certeza do que é um arquivo ou diretório, ou se ele pertence ao laboratório, mantenha-o exatamente como está. Um arquivo que sobrou é um problema pequeno; uma remoção errada pode não ter volta.
4. Inspecione com comandos que apenas leem, como `pwd -P`, `ls -a` e `cat`, ou com os programas auxiliares somente de leitura que alguns laboratórios fornecem. Leia a mensagem e o ponto de verificação anterior a ela.
5. Continue somente a partir de um estado que você consegue explicar e que corresponde ao ponto de verificação documentado. Caso contrário, use as instruções de recuperação do módulo (veja a próxima seção).
6. Se ainda assim não conseguir identificar o que está errado, interrompa o exercício e [peça ajuda](#como-pedir-ajuda). Parar é um resultado correto, não um fracasso.

## Instruções de recuperação

Cada módulo explica o que fazer se você for interrompido, fechar o terminal ou cometer um erro. Procure a seção sobre retomar uma sessão interrompida e as orientações de recuperação junto ao passo em que algo deu errado. Use-as em vez de recomeçar às cegas ou repetir um bloco que falhou, e nunca apague coisas "para ver se resolve". A limpeza remove apenas o que o laboratório criou, e somente depois das verificações que o módulo descreve.

## Como pedir ajuda

Se você estuda por conta própria e um módulo orienta a buscar ajuda, ou se você não consegue explicar o que está vendo:

- **Deixe o laboratório como está.** Mantenha todos os arquivos, não inicie nada novo e não apague nada. Mantenha o shell do laboratório aberto, se ainda o tiver. Alguns módulos acrescentam regras para a espera, como não enviar nenhum sinal; siga-as.
- **Peça ajuda a uma pessoa** que possa olhar a situação com você, como um instrutor, um mentor ou um colega experiente. Mostre a saída que você viu e o passo do módulo de onde ela veio.
- **Relate um problema no próprio módulo** pelas GitHub Issues públicas do projeto, como descrito em [How to give feedback](../README.md#how-to-give-feedback) (em inglês). É um canal assíncrono e público, não um suporte em tempo real: a resposta pode demorar e não é garantida. Tudo o que você publica ali é público. Nunca publique credenciais, tokens, chaves ou informações pessoais e não cole sessões inteiras do terminal. Descreva o que aconteceu com as suas palavras e inclua somente as poucas linhas relevantes, depois de remover caminhos privados, nomes de usuário, nomes de máquinas e qualquer outra coisa que identifique você.

A ajuda pode demorar. Deixar o laboratório como está enquanto você espera não é um problema. Nos módulos que iniciam um programa, o módulo informa por quanto tempo esse programa é executado antes de terminar sozinho.

## Onde guardar suas anotações

O módulo pede que você registre algumas informações, como o caminho da sua pasta de prática. Guarde as suas anotações de aprendizagem em um lugar comum **fora da pasta de prática**, porque a limpeza apaga essa pasta. Um editor de texto ou uma folha de papel funcionam bem, e as anotações sobrevivem à limpeza.

- **Os arquivos dos exercícios ficam na pasta de prática.** Arquivos que um exercício pede para criar ou alterar devem permanecer onde o módulo os coloca. Não os mova para fora só para guardá-los.
- **Nunca copie informações sensíveis para as anotações.** Não escreva senhas, tokens, chaves ou informações pessoais reais, nem cole saídas sensíveis do terminal. Os exemplos falsos dos módulos são identificados como sintéticos.
- **Você pode guardar um resumo curto e seguro** do que observou, fora do laboratório, como registro pessoal do seu progresso.

## Como saber que você terminou

Cada módulo termina com os **Critérios de conclusão** (**Completion Criteria**, nos módulos em inglês), uma lista de evidências que você deve conseguir apresentar. Percorra a lista linha por linha. Se faltar a evidência de um item obrigatório, você ainda não foi aprovado nesse item e deve repetir essa parte. Se você não conseguiu produzir a evidência, por exemplo porque uma verificação fez você parar ou porque falta uma ferramenta, o item fica **pendente** (alguns módulos dizem *não verificado*) até que você consiga. Uma explicação correta não substitui uma evidência prática ou de segurança que esteja faltando. Isto é **autoavaliação**, não uma certificação, e o projeto não verifica os seus resultados.

## Seu caminho

Os módulos têm uma **ordem recomendada**, mostrada abaixo, e alguns **pré-requisitos obrigatórios**. Somente os pré-requisitos são obrigatórios:

- Conclua primeiro Operações Seguras com Arquivos no Terminal. Todos os outros módulos o exigem.
- Depois disso, os módulos 2, 3, 4 e 5 podem ser feitos em qualquer ordem; nenhum deles exige outro.
- Network Connectivity Diagnosis exige Local Processes and Logs.

A ordem recomendada:

1. **Comece agora:** [Encontre um diretório inicial](locales/pt-BR/modules/terminal-file-operations.md#encontre-um-diretório-inicial), no primeiro módulo, [Operações Seguras com Arquivos no Terminal](locales/pt-BR/modules/terminal-file-operations.md). Leia antes a Visão geral e os Pré-requisitos, se ainda não leu.
2. [Acesso Local e Segredos de Teste](locales/pt-BR/modules/local-access-and-secrets.md) (quem pode ler ou alterar um arquivo e o que compartilhar). Exige o módulo 1.
3. [Gerenciamento de Mudanças Locais com Git](locales/pt-BR/modules/git-change-management.md) (registrar e desfazer mudanças). Exige o módulo 1.
4. [Safe Shell Script Automation](modules/shell-script-automation.md) (em inglês; escrever um pequeno script que confere a própria entrada e se recusa a sobrescrever trabalho existente). Exige o módulo 1.
5. [Local Processes and Logs](modules/process-and-log-inspection.md) (em inglês; descobrir a qual programa um processo corresponde, ler os logs dele como evidência e encerrá-lo somente quando isso for justificado). Exige o módulo 1.
6. [Network Connectivity Diagnosis](modules/network-connectivity-basics.md) (em inglês; descobrir por que uma requisição a um pequeno serviço no seu próprio computador falha, uma camada por vez, sem alterar as configurações de rede). Exige o módulo 5.

As traduções dos módulos 2 e 3 estão desatualizadas em relação ao inglês. Até que sejam atualizadas, siga as versões em inglês, [Local Access and Synthetic Secrets](modules/local-access-and-secrets.md) e [Local Git Change Management](modules/git-change-management.md), para as instruções de laboratório e de segurança.

A [trilha de aprendizagem de Fundamentos](learning-paths/foundations.md) (em inglês) explica por que esta ordem é recomendada.

Todos os módulos foram executados somente em Linux, com limitações documentadas. Antes de confiar nas saídas esperadas de um módulo, leia a **Situação da verificação** (**Verification status**, nos módulos em inglês) no início dele. Ela diz o que foi e o que não foi testado, e em quais sistemas. As versões em português dos módulos são rascunhos que aguardam revisão humana.

## Glossário

| Termo | Significado |
| --- | --- |
| Terminal | A janela em que você digita comandos e lê as respostas. |
| Shell | O programa dentro do terminal que lê os seus comandos e os executa. |
| Prompt | O texto que o shell mostra quando está pronto para um comando, muitas vezes terminando em `$` ou `%`. |
| Comando | Uma instrução que você digita, como `pwd`. |
| Argumento | Informação extra passada a um comando, como o nome de um arquivo. |
| Saída | O que um comando imprime de volta. |
| Diretório | Uma pasta. |
| Caminho (path) | O endereço de um arquivo ou diretório, como `/home/learner`. |
| Diretório pessoal (home) | A sua pasta pessoal no computador. |
| Permissão | Uma regra sobre quem pode ler, alterar ou executar um arquivo. |
| Segredo | Informação que deve permanecer privada, como uma senha ou chave. Os exercícios usam segredos falsos. |
| Git | Uma ferramenta que registra o histórico de mudanças em arquivos. |
| Repositório | Uma pasta cujas mudanças o Git registra. |
| Shell filho | Um shell separado iniciado dentro do atual, na mesma janela de terminal. O prompt pode ficar diferente, e variáveis definidas nele podem não existir fora. Digite `exit` para voltar. Alguns laboratórios iniciam um de propósito. |
| Ponto de verificação | A descrição do que você deve ver antes de seguir adiante. |
| Descartável | Que pode ser apagado com segurança. As pastas de prática são descartáveis. |
| Laboratório (diretório do laboratório) | O novo diretório de prática que você cria para um módulo, também chamado de espaço de trabalho. Ele pertence a você: os exercícios alteram somente o que está dentro dele, conforme as instruções, e a limpeza o remove. O caminho absoluto dele é a **raiz do laboratório**. |
| Shell do laboratório | O shell filho que você inicia para o laboratório de um módulo. Alguns módulos exigem que você o mantenha aberto até o fim de uma etapa. |
| Infraestrutura do laboratório | Um bloco que cria arquivos fornecidos, exatamente como estão, como dados de prática ou um pequeno programa que o laboratório oferece. Execute-o uma vez, como está escrito. A sintaxe dele não é avaliada. |
| Programa fornecido | Um programa que a infraestrutura do laboratório cria para você, como um pequeno worker (processo que trabalha em segundo plano) ou servidor. Execute-o como o módulo descreve e nunca o edite. |
| Verificação de segurança | Comandos dentro de um bloco do laboratório que testam uma condição, como a sua localização ou um caminho registrado, antes de uma ação. Quando a condição não é atendida, eles imprimem uma linha `STOP` em vez de agir. Alguns módulos chamam um bloco assim de *helper* (auxiliar). |
| Programa auxiliar (helper program) | Um programa fornecido cuja única função é observar e informar, por exemplo se um programa do laboratório ainda está em execução. Ele não envia sinais e não altera arquivos. |
| Falha intencional esperada | Uma falha que o módulo anuncia com antecedência como parte do exercício. Veja [O que significa STOP](#o-que-significa-stop). |
| Linha `STOP` | Uma linha que começa com `STOP`, impressa por uma verificação de segurança. Pare no passo afetado e não execute mais nenhum comando do módulo até que as condições documentadas para continuar sejam atendidas; veja [O que significa STOP](#o-que-significa-stop). |
| Prompt de continuação | O prompt, muitas vezes `>`, que o shell mostra enquanto um comando está incompleto. Nunca o digite. |
