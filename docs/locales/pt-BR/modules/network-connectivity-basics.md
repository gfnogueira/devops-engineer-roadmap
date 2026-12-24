# Diagnóstico de Conectividade de Rede

## Visão geral

**Competência:** `network-connectivity-basics` · **Nível:** Fundamentos · **Revisão da avaliação:** 1

Um programa no seu computador “não consegue alcançar o serviço”. Alguém sugere as respostas de sempre: o firewall está bloqueando, o DNS está quebrado, reinicie tudo. Neste módulo, você aprende a responder com evidências. Você inicia um pequeno serviço web seu, no seu próprio computador, envia requisições a ele e observa requisições diferentes falharem de maneiras diferentes. Para cada resultado, você pergunta qual camada a evidência descreve e sobre quais camadas ela não diz nada.

O raciocínio acompanha as camadas de uma requisição, uma de cada vez:

1. **Nome:** quais endereços este cliente obteve para o nome que recebeu?
2. **Endereço:** qual endereço o cliente tentou, e qual endereço o serviço realmente usa?
3. **Processo:** o processo do serviço está em execução agora, e onde ele disse que ficaria em escuta?
4. **Conexão:** uma conexão TCP foi estabelecida?
5. **Resposta:** chegou uma resposta HTTP, e com qual código de status?
6. **Diagnóstico:** qual camada falhou, o que a evidência não mostra e qual é a menor próxima ação que se justifica?

Um resultado em uma camada não prova a seguinte. Um nome que resolve não mostra que alguma coisa aceita conexões. Uma porta aberta não mostra que a aplicação funciona. Uma requisição que falhou não mostra que há um firewall envolvido. Siga **Aprender → Praticar → Construir → Validar**: leia os conceitos, percorra um laboratório guiado com um servidor fornecido, diagnostique uma situação diferente no desafio e depois compare suas evidências com cada critério de conclusão. Você é avaliado pelo seu raciocínio e pelas suas evidências, não por lembrar nomes de comandos.

**Situação da verificação: executado em Linux em um único ambiente de referência e, por um script, em um único Mac, com limitações documentadas.** O texto, os programas fornecidos e as fontes indicadas foram revisados em 2026-12-14. Na mesma data, o módulo foi executado em Linux, em um único ambiente de referência descartável (Ubuntu 24.04 em arm64, Python 3.12.3, curl 8.5.0, `dash` como `/bin/sh`, sem nenhuma rede além do loopback): o laboratório guiado na ordem documentada, o desafio resolvido com uma solução de referência, e não por uma pessoa que estivesse aprendendo, os caminhos de recuperação e de retomada e verificações selecionadas de falha, de sinais, de tempo de vida e de segurança, entre elas um servidor que terminou sozinho depois do seu tempo de vida nominal. Essa execução produziu cinco achados; foram corrigidos o tratamento que o servidor fornecido dava a um tipo incomum de arquivo e duas das suas mensagens de log, várias explicações foram esclarecidas, as verificações afetadas foram executadas de novo, e uma revisão independente veio em seguida. Esta revisão difere da última que foi executada apenas nas explicações: cada bloco de comandos e os dois programas fornecidos são idênticos, byte a byte, aos daquela, mas este texto exato não foi executado novamente do início ao fim. Em 2026-12-22, um script também executou o laboratório guiado, o desafio com a mesma solução de referência e cenários negativos e de recuperação em um único Mac (macOS 27.2.1, Apple silicon, o Python 3.9.6 que as ferramentas de desenvolvedor da Apple fornecem, curl 8.7.1, `/bin/sh` fornecido pelo `bash` 3.2), em um diretório pessoal descartável. Todas as verificações passaram, com uma diferença em relação ao Linux, que o passo 11 agora descreve: no Mac, a conexão que falhou terminou com um timeout (status `28` do `curl`), e não com uma recusa (status `7`). Nos dois ambientes, os comandos foram enviados por um script, na velocidade da máquina; nenhuma pessoa que estivesse aprendendo percorreu o módulo, e as perguntas de conhecimento, o fechamento real de um terminal e o tempo que o módulo leva não foram testados. Não validados: outras versões do macOS e um diretório pessoal real no macOS, outros sistemas Linux, WSL (não suportado nesta versão beta), outras versões do Python e do `curl` e o comportamento em computadores diferentes. As saídas descritas abaixo correspondem ao que foi observado no ambiente Linux, e o passo 11 descreve também o que foi observado no Mac; em qualquer outro lugar, elas são resultados esperados. Se o seu sistema for diferente, investigue antes de supor um erro, e pare se uma verificação de segurança não se comportar como descrito. Detalhes: [relatório de validação em Linux](../../../validation/network-connectivity-basics-linux-l1-net-closure.md) e [relatório de validação em macOS](../../../validation/network-connectivity-basics-macos-validation.md) (ambos em inglês). A tradução em português não teve uma validação de execução própria; essas evidências se referem ao módulo em inglês.

## Por que isso importa

“Não consegue conectar” é um dos relatos mais comuns no trabalho de operações, e um dos que mais recebem diagnóstico errado. Uma conexão envolve várias etapas separadas: um nome vira um endereço, um cliente se conecta a um endereço e a uma porta, é preciso que um programa esteja aceitando conexões ali, e esse programa precisa responder corretamente à requisição. Cada etapa pode falhar por conta própria, e cada falha deixa evidências diferentes.

Adivinhar a causa custa caro e, às vezes, é perigoso. Abrir no firewall uma porta que nunca teve relação com o problema amplia o que outras máquinas conseguem alcançar. Alterar configurações de resolução de nomes pode quebrar programas que não têm nada a ver com o caso. Reiniciar um serviço saudável interrompe quem o está usando e pode mudar justamente os detalhes, como a porta dele, de que um cliente depende. Encerrar um processo que apenas ocupa uma porta pode interromper o trabalho de outra pessoa.

Por isso, engenheiros que operam serviços separam as perguntas: *qual endpoint o cliente usou*, *o que está em escuta ali*, *o que o servidor registrou* e *o que as evidências justificam*. Este módulo pratica esses hábitos em um serviço vinculado à interface de loopback do seu próprio computador, com dados sintéticos. Tópicos maiores, como servidores de nomes, roteamento, firewalls, conexões criptografadas e contêineres, usam o mesmo raciocínio em escala maior; eles ficam fora de Fundamentos.

## Pré-requisitos

**Competência obrigatória:** [Processos Locais e Logs](process-and-log-inspection.md) e, por meio dele, [Operações Seguras com Arquivos no Terminal](terminal-file-operations.md). Você deve ser capaz de:

- iniciar um programa em segundo plano com seu próprio par de arquivos de log, salvar `$!` imediatamente e explicar o papel de `$$`;
- distinguir a linha de inicialização e a linha final de um programa dos registros históricos e dizer por que um PID em um log não é prova de identidade;
- ler os vereditos `ACTIVE`, `ENDED`, `NOT STARTED` e `UNRESOLVED` de um auxiliar e tratar `UNRESOLVED` como desconhecido, nunca como terminado;
- solicitar `TERM` somente a partir do shell original do laboratório, depois de uma confirmação, e manter separados a solicitação, o relato do programa e o término observado;
- fazer a limpeza somente depois que todos os programas do laboratório terminaram, removendo os arquivos identificados pelo nome explícito, com `rm -i` e `rmdir`.

Este módulo reutiliza essas regras sem ensiná-las de novo. Se alguma delas parecer incerta, revisite primeiro o pré-requisito.

**Não obrigatórios:** [Automação Segura com Scripts de Shell](shell-script-automation.md), [Acesso Local e Segredos de Teste](local-access-and-secrets.md) e [Gerenciamento de Mudanças Locais com Git](git-change-management.md). Os programas fornecidos são explicados abaixo; escrevê-los não faz parte da sua avaliação.

Ambiente necessário:

- Um computador local com Linux ou macOS, com `/bin/sh`, `python3`, `curl`, `ps`, `kill` e os utilitários usados no pré-requisito (`env`, `pwd`, `ls`, `mkdir`, `cat`, `printf`, `head`, `tail`, `sleep`, `cmp`, `cp`, `mv`, `rm`, `rmdir`, `test`, `sh`). O passo 2 verifica `python3`, `curl` e `ps` antes que qualquer passo dependa deles.
- **Python:** o servidor fornecido foi escrito para Python 3 e usa somente a biblioteca padrão. A referência pretendida é Python **3.12 ou posterior**. O servidor se recusa a rodar em versões do Python anteriores à 3.8, porque não usa nada mais novo que a 3.8; esse é um requisito de recursos, não uma declaração de suporte. **Somente o Python 3.12.3, em um único sistema Linux, e o Python 3.9.6, em um único Mac, foram executados com este módulo**; as outras versões tiveram apenas a sintaxe verificada.
- **curl:** a referência pretendida é o curl **8.x**. As opções usadas existem há muito tempo, mas **somente o curl 8.5.0, em um único sistema Linux, e o curl 8.7.1, em um único Mac, foram executados com este módulo**. A redação da saída de diagnóstico dele varia entre versões, e algumas linhas descritas abaixo podem ter outra redação ou não aparecer na sua; [como ler os resultados do curl](#como-ler-os-resultados-do-curl) explica quais evidências não dependem dessa redação.
- Uma conta de usuário comum e um diretório local, pessoal e gravável, como no [passo a passo do diretório inicial](terminal-file-operations.md#encontre-um-diretório-inicial) do pré-requisito.

Não é necessário ter acesso de administrador, acesso à internet, conta de nuvem, Docker nem serviço pago. Nunca acrescente `sudo` a um comando deste módulo. Não instale nem altere software como passo deste módulo: se faltar uma ferramenta, o passo 2 manda você parar. Instalar uma ferramenta que falta é uma decisão à parte sobre o seu próprio computador, tomada fora deste módulo; se você a tomar, volte e recomece o laboratório a partir do passo 1, para que as verificações do passo 2 sejam executadas de novo antes que qualquer coisa dependa delas. No macOS, digitar `python3` em um computador sem as ferramentas de desenvolvedor de linha de comando da Apple pode abrir uma janela de diálogo que oferece instalá-las; instalá-las é uma decisão sua, fora deste módulo, e o módulo não depende disso. Tudo de que você precisa para o diagnóstico é explicado abaixo.

Os termos **falha esperada**, **linha `STOP` impressa**, **instrução de parar** e **pedir ajuda** significam exatamente o mesmo que no pré-requisito; veja a [seção Pré-requisitos](process-and-log-inspection.md#pré-requisitos) dele. Em resumo: parar significa não executar mais nenhum comando do módulo, não enviar nenhuma requisição nem nenhum sinal e não apagar nada, enquanto você inspeciona com comandos que apenas leem e com o auxiliar somente de leitura do laboratório. O servidor fornecido termina sozinho depois de um tempo de vida nominal, descrito em [o servidor do laboratório e seu tempo de vida](#o-servidor-do-laboratório-e-seu-tempo-de-vida); esse limite vale apenas para este programa do laboratório. O guia [Comece aqui](../../../start-here.pt-BR.md#como-inserir-um-bloco-de-código) explica como inserir blocos de código, e [O que significa STOP](../../../start-here.pt-BR.md#o-que-significa-stop) explica os mesmos termos para o curso inteiro. As instruções deste módulo valem além dessas, nos pontos em que aparecem.

As mensagens impressas pelo `curl`, pelo Python, pelo shell e por outros utilitários dependem das versões deles e da configuração de idioma do seu sistema; por isso, uma mensagem citada aqui pode ter outra redação no seu sistema. Identifique os resultados pelos status de saída, pelos códigos de status HTTP, pelas linhas que os programas fornecidos escrevem e pelos vereditos do auxiliar. Os programas fornecidos imprimem seu próprio texto fixo, em inglês, em qualquer sistema.

## Objetivos de aprendizagem

Ao final, você será capaz de:

- **O1 — Localizar o endpoint do serviço a partir de evidências:** iniciar o servidor de laboratório fornecido, confirmar com evidências de processo que o processo é a execução que você iniciou e ler o endereço e as portas que ele registrou na própria linha de inicialização. Validar um endpoint contra esse registro antes de enviar uma requisição a ele. Explicar por que uma listagem de processos, um socket em escuta, um registro de inicialização ou uma conexão bem-sucedida não estabelece, sozinho, qual programa respondeu nem de quem é um endpoint.
- **O2 — Separar as camadas de uma requisição:** para uma dada requisição, determinar para quais endereços um nome foi resolvido para um programa, qual endereço e qual porta o cliente tentou, se uma conexão TCP foi estabelecida e se uma resposta HTTP chegou. Usar em conjunto o status de saída do cliente, a saída detalhada dele, o código de status HTTP e os registros do servidor, e distinguir uma evidência que você observou de um mapeamento de endereço que você mesmo forneceu.
- **O3 — Interpretar falhas sem ir além das evidências:** distinguir uma falha de resolução de nomes, uma falha ao conectar, uma recusa explícita, um timeout durante a conexão, um timeout depois de estabelecida a conexão e um status de erro HTTP. Correlacionar cada observação do cliente com evidências do servidor e rejeitar conclusões sem sustentação sobre firewalls, resolução de nomes, reinicializações e saúde do serviço.
- **O4 — Escolher uma próxima ação proporcional e verificá-la:** escolher a menor ação que as evidências justificam, executá-la sem sondar portas não relacionadas, sem alterar a configuração de rede do host e sem encerrar um processo que você não confirmou, e verificar o resultado com evidências do cliente e do servidor.
- **O5 — Recuperar e limpar:** lidar com uma porta ocupada, uma inicialização que falhou, um servidor que terminou sozinho e um shell perdido usando apenas observação, um novo rótulo de execução e `TERM` confirmado. Estabelecer que nenhum servidor do laboratório continua ativo antes de remover os arquivos do laboratório pelo nome explícito.

## Conceitos fundamentais

### Nomes, endereços e portas

Um **nome de host** (hostname), como `localhost`, é um nome para um computador. Os programas não conseguem se conectar a um nome; eles se conectam a um **endereço IP**, como `127.0.0.1` (um endereço IPv4) ou `::1` (um endereço IPv6). Uma **porta** é um número de 1 a 65535 que seleciona um serviço naquele endereço. Um endereço junto com uma porta, escrito `127.0.0.1:8080` no caso do IPv4, é um **endpoint**.

A **interface de loopback** é uma interface de rede que existe somente dentro do seu computador. O tráfego para `127.0.0.1` ou `::1` nunca sai da máquina. O loopback é **local ao computador, não privado para você**: outras contas de usuário e outros programas do mesmo computador também conseguem se conectar a um endpoint de loopback. É por isso que o laboratório usa somente dados sintéticos e que o servidor dele responde apenas a requisições simples e inofensivas.

### Resolução de nomes

A **resolução de nomes** (name resolution) transforma um nome em um ou mais endereços. Normalmente, o programa pede isso a uma biblioteca do sistema operacional, que consulta arquivos locais, caches ou servidores de nomes, conforme a configuração do sistema. Três fatos importam para o diagnóstico:

- Um nome pode resolver para **vários endereços**. É comum `localhost` resolver tanto para `::1` quanto para `127.0.0.1`, em uma ordem que depende do sistema.
- A resolução é feita por **cada cliente**, no momento em que ele roda, e dois programas podem obter respostas diferentes. Alguns programas tratam `localhost` de forma especial em vez de perguntar ao sistema; o padrão sobre nomes de uso especial permite que os aplicativos façam isso ([RFC 6761, seção 6.3](https://www.rfc-editor.org/rfc/rfc6761#section-6.3)).
- Uma resolução bem-sucedida mostra apenas que o cliente obteve endereços. Ela não diz nada sobre se alguma coisa aceita conexões nesses endereços.

Este laboratório nunca se conecta a um endereço só porque um nome resolveu para ele. Quando precisa de um nome em uma requisição, ele dá ao `curl` um mapeamento explícito desse nome para `127.0.0.1`. Um mapeamento assim é algo que **você forneceu**, não uma evidência de como o nome resolve. O módulo mantém separados esses dois tipos de evidência.

### Escutar, conectar e responder

Um programa servidor que quer receber conexões **vincula** (bind) um socket a um endpoint e depois **escuta** (listen) nele. Um cliente **se conecta** a um endpoint. Nas conexões TCP usadas aqui, estabelecer uma conexão é uma troca curta, feita pelos sistemas operacionais dos dois lados. Só depois que a conexão está **estabelecida** o cliente envia uma **requisição** HTTP (request), e só então o servidor pode enviar uma **resposta** HTTP (response) com um **código de status** (status code), como `200` (a requisição teve sucesso), `404` (o servidor não encontra o recurso pedido) ou `503` (o servidor não está pronto para atender à requisição).

Disso decorrem vários fatos:

- Um endpoint em que nada está em escuta normalmente rejeita de imediato uma tentativa de conexão. No seu próprio computador, o `curl` então informa que não conseguiu conectar, e a saída detalhada dele muitas vezes diz que a conexão foi **recusada** (refused).
- Uma porta pode estar **em uso sem aceitar conexões**. O servidor do laboratório ocupa uma segunda porta, que ele chama de `reserved` (reservada): ele se vinculou a ela, mas nunca escuta nela. Nenhum outro programa consegue escutar nesse mesmo endpoint enquanto o servidor o ocupa, e as conexões a ele falham. A forma da falha depende do sistema operacional. No sistema Linux em que este módulo foi executado, a tentativa foi recusada na hora. No Mac, ela não recebeu resposta nenhuma, e o `curl` desistiu quando o tempo limite de conexão foi atingido.
- Uma porta **não fica reservada para você depois que o seu programa termina**. Assim que um socket em escuta é fechado, qualquer programa do computador pode pegar a mesma porta: às vezes na hora, às vezes só depois de um intervalo, porque o sistema operacional pode manter por algum tempo, em estado de fechamento, as conexões recentes daquela porta, e opções do socket influenciam se um novo bind é permitido nesse período. Portanto, nem o desaparecimento de um socket em escuta nem o término do processo dele garantem que um novo bind funcione imediatamente, e nenhum dos dois torna a porta sua. Um número de porta que você usou antes não é, portanto, evidência do que está ali agora. Este laboratório nunca envia uma requisição a um endpoint que o seu servidor atual não registra.
- Um servidor iniciado com a porta `0` pede ao sistema operacional que escolha uma porta livre. O servidor do laboratório faz isso; assim, ele evita as portas que outros programas já usam, e imprime a porta que recebeu.
- Se um programa pede um endpoint específico que já está em uso, o sistema operacional recusa, e o programa normalmente informa **address already in use** (endereço já em uso). O programa que já ocupa a porta é o **ocupante**. A presença dele não diz nada sobre se ele está saudável nem de quem ele é.

### Evidências em cada camada

Evidências diferentes estabelecem fatos diferentes. Mantenha-as separadas:

| Fato | Evidência neste laboratório | O que ela não estabelece |
| --- | --- | --- |
| Estado atual do processo | O veredito `ACTIVE` do auxiliar: um `ps` que funciona mostra o PID registrado executando o comando esperado, e o log não tem linha final | Que o processo está em escuta agora, nem que ele responde corretamente |
| Registro histórico de inicialização | A linha de inicialização do servidor, `listening=127.0.0.1:N reserved=127.0.0.1:M` | Que as portas continuam ocupadas: ela registra o que era verdade na inicialização |
| Observação atual dos sockets em escuta (opcional) | Uma listagem do `ss` (Linux) ou do `lsof` (macOS) que mostra um socket em escuta em `127.0.0.1:N` | Qual programa é o dono dele (a menos que a ferramenta mostre um processo que você consiga confirmar), nem que a aplicação funciona |
| Resolução de nomes | Os endereços que um programa recebeu para um nome | Que alguma coisa aceita conexões ali, nem que outro programa recebe a mesma resposta |
| Conexão TCP estabelecida | Na saída de `curl -v`, as linhas que começam com `>`: o `curl` só envia uma requisição em uma conexão estabelecida. Muitas versões também imprimem uma linha dizendo que a conexão foi feita, como `* Connected to ...` (curl 8.5.0) ou `* Established connection to ...`; a redação dela, e até o fato de ela aparecer, variam conforme a versão | Que o servidor recebeu ou processou a requisição, que uma resposta vai chegar, nem qual programa aceitou a conexão |
| Resposta HTTP | Status de saída `0` do `curl` junto com um código HTTP de três dígitos diferente de `000` | Que a aplicação está saudável: `404` e `503` também são respostas |
| Registro da requisição no lado do servidor | Uma linha `request:` **nova** no log do servidor, indicando o caminho, o status que o servidor escolheu e o desfecho: `written` (a escrita teve sucesso: o servidor entregou a resposta ao sistema operacional), `not written: ...` (o servidor não tentou escrever) ou `write failed: ...` (a tentativa falhou) | Que o cliente recebeu a resposta: `written` não é entrega. Uma linha que já estava no log não diz nada sobre uma requisição posterior |
| Conteúdo da resposta | Somente em `/health`, o corpo contém `label=net-1 pid=P` com o seu PID. Os outros caminhos devolvem seu próprio conteúdo documentado, sem rótulo nem PID | Sozinho, qual programa respondeu: texto pode ser copiado. Ele só sustenta a identidade em conjunto com a confirmação e com um novo registro do servidor |

Nenhuma linha, sozinha, estabelece quem respondeu a uma requisição; [portas ocupadas e respostas de origem inesperada](#portas-ocupadas-e-respostas-de-origem-inesperada) mostra como o laboratório as combina.

A **confirmação de endpoint**, usada antes de toda requisição neste laboratório, combina as duas primeiras linhas com as evidências de shell do pré-requisito: o servidor precisa estar `ACTIVE`, o PID precisa ser o que o seu shell do laboratório salvou, o seu shell do laboratório precisa ser o pai dele, e a porta que você digitou precisa ser uma das portas da linha de inicialização dele. Essa é a evidência de propriedade mais forte que este laboratório tem, e ainda assim não é uma prova contra um adversário que age de propósito.

### Como ler os resultados do curl

O `curl` envia uma requisição e informa o que aconteceu por vários canais separados. O laboratório usa sempre a mesma forma de comando:

```text
curl -q --noproxy '*' -sS --connect-timeout 3 --max-time 5 -w '\nHTTP code: %{http_code}\n' URL
printf 'curl status: %s\n' "$?"
```

Esta forma geral aparece apenas para explicar as partes dela; os blocos do laboratório, abaixo, fornecem a URL.

- `-q`, que precisa vir primeiro, faz o `curl` ignorar um arquivo de configuração pessoal; assim, opções que você definiu em outro lugar não conseguem mudar o resultado.
- `--noproxy '*'` diz ao `curl` para não enviar a requisição por meio de um proxy, mesmo que haja um configurado no seu ambiente. Um proxy responderia no lugar do servidor do laboratório e contaminaria as evidências.
- `-sS` esconde a exibição de progresso, mas ainda imprime uma mensagem de erro em caso de falha.
- `--connect-timeout 3` limita apenas o tempo para estabelecer a conexão. `--max-time 5` limita a transferência inteira. Toda requisição deste laboratório tem limite de tempo.
- `-w '\nHTTP code: %{http_code}\n'` imprime o código de status HTTP depois do corpo da resposta.
- `-v`, acrescentado em alguns passos, imprime linhas de diagnóstico, a saída detalhada (verbose): as linhas que começam com `*` são informações do próprio `curl`, as linhas com `>` são o que ele enviou, e as linhas com `<` são o que ele recebeu. As linhas com `*` têm redação diferente entre as versões do `curl`, e algumas versões imprimem menos linhas desse tipo; as linhas com `>` e `<` mostram a própria requisição e a própria resposta HTTP.

Leia o **status de saída** e o **código HTTP** em conjunto:

| Status do curl | Código HTTP | O que significa | O que não significa |
| --- | --- | --- | --- |
| `0` | `200` | Chegou uma resposta HTTP com status `200` | Que o conteúdo está correto nem que o serviço está saudável de modo geral |
| `0` | `404`, `503` ou outro código | Chegou uma resposta; o servidor informou um problema com esta requisição | Uma falha de rede: a rede funcionou |
| `6` | `000` | O `curl` não conseguiu resolver o nome do host | Que o serviço está fora do ar |
| `7` | `000` | O `curl` não conseguiu conectar ao host | Qual é o motivo: leia a saída detalhada; “refused” (recusada) é um dos motivos possíveis |
| `28` | `000` ou um código | O tempo limite foi atingido | Em qual fase ocorreu o timeout: a saída detalhada mostra se antes disso uma conexão foi estabelecida |

`000` é o que o `curl` imprime em `%{http_code}` quando não tem nenhum código de status HTTP para mostrar; **não** é um status enviado por algum servidor. (O manual do `curl` não declara esse valor; ele foi observado com o curl 8.5.0 quando este módulo foi executado.) Um status diferente dos listados acima é outra falha; leia a mensagem de erro do `curl` e pare se não conseguir explicá-la.

O laboratório nunca usa `--fail`. Com essa opção, o `curl` transforma as respostas de erro HTTP no status de saída `22`, o que esconderia a diferença entre “o servidor respondeu com um erro” e “nenhuma resposta chegou”, justamente a diferença que você está aprendendo a enxergar.

### Timeouts

Um **timeout** (tempo limite esgotado) é um limite escolhido por um programa, não um diagnóstico. Dois casos parecem iguais no status de saída e significam coisas diferentes:

- **Timeout durante a conexão:** nenhuma conexão foi estabelecida antes do limite. Entre os motivos possíveis estão um endpoint que descarta em silêncio as tentativas de conexão, uma rede congestionada ou um host distante. Este laboratório **não** se propõe a criar esse caso, porque fazê-lo de propósito exigiria alterar configurações de firewall ou de roteamento. No macOS, o passo 11 o produziu mesmo assim quando este módulo foi executado ali, porque o sistema deixou a tentativa de conexão sem resposta. No Linux, você o aprende apenas como conceito.
- **Timeout depois da conexão:** a conexão foi estabelecida, a requisição foi enviada, e nenhuma resposta completa chegou antes do limite. O servidor pode estar lento, ocupado ou travado. No laboratório, você cria esse caso deliberadamente.

O status de saída `28`, sozinho, não diz qual dos casos aconteceu. A saída detalhada diz. Se ela mostra a requisição que o `curl` enviou, isto é, linhas que começam com `>`, como `> GET /slow HTTP/1.1`, antes da mensagem de timeout, a conexão foi estabelecida primeiro, porque o `curl` só envia uma requisição em uma conexão estabelecida. Com o curl 8.5.0 também aparece uma linha que começa com `* Connected to`; outras versões usam outra redação para essa linha, por exemplo `* Established connection to`, ou podem não imprimi-la só com `-v`; por isso, não dependa da redação exata dela. Se não há linhas com `>` nem uma linha dizendo que uma conexão foi feita, nenhuma conexão foi estabelecida. As linhas enviadas mostram o que o `curl` entregou à conexão, não que o servidor recebeu ou processou a requisição; só o registro do próprio servidor pode mostrar isso. Nenhum dos dois casos é, sozinho, evidência de um firewall.

### Portas ocupadas e respostas de origem inesperada

Quando um servidor não consegue iniciar porque o endpoint dele está em uso, as respostas seguras são, em ordem: ler a recusa, confirmar com as suas evidências registradas se o ocupante é o seu próprio servidor do laboratório e, se não for, usar um endpoint diferente, o que neste laboratório significa a porta `0` e um novo rótulo de execução. **Nunca encerre o ocupante** para abrir espaço: uma listagem de portas não estabelece qual programa ocupa a porta, de quem ele é nem o que ele está fazendo, e encerrá-lo poderia interromper o trabalho de outra pessoa. Nunca escolha, a partir de uma listagem, um processo para enviar um sinal.

**Quem respondeu?** Uma confirmação estabelece que o seu servidor estava `ACTIVE` e que registrou aquela porta no momento da verificação. Ela não estabelece, sozinha, qual programa respondeu à requisição que veio em seguida. Para cada requisição, mantenha separadas estas evidências:

1. **Propriedade e estado do processo:** a confirmação imprimiu `CONFIRMED` para exatamente esta porta, imediatamente antes da requisição.
2. **A observação do cliente:** o status do `curl`, o código HTTP e o corpo.
3. **Um novo registro do servidor:** depois da requisição, o log de saída do servidor tem uma linha `request:` que **não estava lá antes**, indicando o caminho que você pediu e o código que o `curl` informou. Uma linha que já estava no log, mesmo com o mesmo caminho e o mesmo código, pertence a uma requisição anterior e não é evidência desta; a `Last line:` que o auxiliar imprime durante uma confirmação é uma linha assim, que já existia. Várias requisições podem deixar linhas idênticas, como acontece com as requisições repetidas a `/health` neste laboratório; portanto, uma linha correspondente no fim do log não basta. O que mostra um novo registro é a contagem: antes de uma requisição, mostre o log de saída com `cat` e conte as linhas `request:` dele; depois da requisição, mostre-o de novo e encontre a única linha que foi acrescentada. Se uma resposta chegou, mas a contagem não aumentou em exatamente um, ou se a linha acrescentada indica outro caminho ou outro código, a evidência está ausente ou é contraditória.
4. **O conteúdo documentado para aquele caminho:** somente `/health` devolve o marcador de identidade, `label=` com o seu rótulo e o seu PID. Os outros caminhos devolvem seu próprio conteúdo, sem marcador: `not found` com `404`, `report unavailable` com `503`, os dados do relatório com `200` em `/report` e `slow response` em `/slow`. Nunca espere um marcador onde o caminho não define um.

Todo resultado pertence a um de quatro tipos:

| O que você observa | O que significa | O que você faz |
| --- | --- | --- |
| Nenhuma resposta HTTP: `HTTP code: 000` com status `7` ou `28` do `curl` | Nada respondeu dentro do limite; portanto, não há autor de resposta para identificar. O servidor ainda pode registrar a requisição mais tarde, com o status que escolheu, como no passo 9 | Interprete a falha com a saída detalhada e com o log do servidor, como o passo descreve |
| Um erro esperado da camada de aplicação, como `404` com `not found` ou `503` com `report unavailable`, junto com um novo registro correspondente do servidor | O seu servidor respondeu e informou um problema com esta requisição | Continue; o passo explica o erro |
| Uma resposta sem um novo registro correspondente do servidor, um novo registro para outro caminho ou outro código, um corpo diferente do conteúdo documentado para aquele caminho ou um corpo de `/health` sem o seu rótulo e o seu PID | **Evidência ausente ou contraditória:** você não consegue estabelecer quem respondeu | Pare, como descrito abaixo |
| Qualquer resposta HTTP vinda da porta `reserved`, ou um corpo de `/health` que indica outro rótulo ou outro PID | Uma **resposta de origem inesperada:** quem respondeu foi alguma coisa que não é o seu servidor | Pare, como descrito abaixo |

Nos dois últimos casos, não envie mais requisições àquela porta, não a investigue com outras requisições e não tente outras portas para encontrar o seu servidor. A linha de inicialização do seu próprio servidor é a única fonte dos endpoints dele; este laboratório nunca varre nem sonda portas.

### O servidor do laboratório e seu tempo de vida

O servidor fornecido, `labserver.py`, é um pequeno programa em Python. Ele escuta somente em `127.0.0.1`; não tem nenhuma opção para escutar em outro lugar. Ele foi escrito para este laboratório, em vez de se usar o comando `http.server` que acompanha o Python, o qual, quando iniciado sem uma opção de bind, escuta em todas as interfaces do computador e serve os arquivos do diretório atual.

O servidor trata uma requisição por vez e responde a quatro tipos de requisição `GET`: `/health`, com o rótulo e o PID dele; `/report`, com o conteúdo de `./data/report.txt` ou com um erro `503` quando esse arquivo não existe ou não pode ser usado; `/slow`, depois de uma pausa de cinco segundos; e qualquer outra coisa, com `404`. A saída padrão dele contém uma linha de inicialização, uma linha `request:` por requisição e uma linha final com `end:` quando ele termina de forma ordenada. O erro padrão dele contém recusas, erros e notas.

O **tempo de vida nominal** dele é de 1200 segundos, contados a partir do início. Há várias limitações, e o módulo as declara abertamente:

- O servidor confere o tempo entre as requisições, pelo menos uma vez por segundo enquanto está ocioso. Uma requisição em andamento termina primeiro; por isso, o servidor pode terminar alguns segundos depois dos 1200 segundos, e até cerca de dez segundos mais tarde se um cliente se conectar e não enviar nada.
- Ele mede o tempo com um relógio que pode não avançar enquanto o computador está em suspensão, e um sistema sobrecarregado pode atrasá-lo ainda mais. Se o servidor for suspenso, por exemplo com Ctrl+Z, ele não faz nada até ser retomado.
- Um timeout de socket limita cada leitura ou escrita individual, não a requisição inteira.
- Uma solicitação `TERM` é tratada entre as requisições: em cerca de um segundo enquanto o servidor está ocioso e, caso contrário, depois da requisição atual. O servidor também trata o `HUP`, que alguns sistemas enviam quando um terminal é fechado, da mesma maneira. Os dois levam à linha final `end: stopped on request (TERM)` (ou `(HUP)`) e ao status de saída `5`. Um programa em segundo plano pode começar com o `INT` ignorado; por isso, o laboratório nunca depende do `INT`.
- A linha final é o relato do próprio servidor. Ela pode faltar se o servidor for encerrado de um modo que ele não consegue tratar (por exemplo, com `KILL`), se o próprio Python falhar ou se o log dele não puder ser escrito. A falta da linha final não prova que o servidor continua em execução, e uma linha final não prova que o processo já desapareceu; o auxiliar combina as duas coisas com uma observação do processo, como no pré-requisito.

O laboratório guiado precisa de muito menos que 1200 segundos de comandos, mas ler e pensar entre os passos pode levar mais tempo. Se o servidor terminar antes de você concluir, você inicia um novo com o próximo rótulo de execução e continua; veja [se o servidor terminar antes de você concluir](#se-o-servidor-terminar-antes-de-você-concluir).

### Recursos do shell usados neste módulo

Os blocos usam os recursos do shell apresentados no pré-requisito: variáveis, `$?`, `$!`, `$$`, `if`, `test`, guardas com `case` e `sleep`. Aparece mais um: você **digita uma atribuição por conta própria**, como `port=41234`, para registrar um valor que leu em um log. Digite o nome da variável, `=` e o número, sem espaços. O bloco seguinte confere o valor antes de usá-lo e nunca confia nele só porque parece um número.

## Recursos recomendados

Use-os para conferir um detalhe enquanto trabalha, não como uma lista de leitura a terminar antes. As páginas abaixo foram abertas e revisadas em **2026-12-14**. Elas podem ser lidas gratuitamente e sem conta. Os recursos estão em inglês.

| Recurso e publicador | Leia para | Escopo e limitações |
| --- | --- | --- |
| [curl man page — curl project](https://curl.se/docs/manpage.html) | As opções [`--connect-timeout`](https://curl.se/docs/manpage.html#--connect-timeout), [`-m, --max-time`](https://curl.se/docs/manpage.html#-m), [`--noproxy`](https://curl.se/docs/manpage.html#--noproxy), [`--resolve`](https://curl.se/docs/manpage.html#--resolve), [`-q`](https://curl.se/docs/manpage.html#-q), [`-w`](https://curl.se/docs/manpage.html#-w), [`-v`](https://curl.se/docs/manpage.html#-v) e [`-f, --fail`](https://curl.se/docs/manpage.html#-f), e a lista “Exit codes”, perto do fim (6, 7, 28, 52, 56); O2, O3 | A página descrevia o curl 8.24.1 quando foi revisada; a sua versão pode ser diferente. Ela não declara o que `%{http_code}` imprime quando nenhuma resposta chegou |
| [HTTP response status codes — MDN Web Docs](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status) | O significado de `200`, `404` e `503`; O2, O3 | Uma referência geral; os códigos de status em si são definidos pelo padrão HTTP |
| [http.server — Python documentation](https://docs.python.org/3/library/http.server.html) | Por que o laboratório não usa o comando de servidor que acompanha o Python: a [opção de bind da linha de comando](https://docs.python.org/3/library/http.server.html#cmdoption-http.server-b) dele usa por padrão todas as interfaces, e o módulo é “not recommended for production” (não recomendado para produção); O1 | Documentação da versão mais recente do Python; versões mais antigas diferem em detalhes |
| [socketserver — Python documentation](https://docs.python.org/3/library/socketserver.html) | [`allow_reuse_address`](https://docs.python.org/3/library/socketserver.html#socketserver.BaseServer.allow_reuse_address), [`handle_request()`](https://docs.python.org/3/library/socketserver.html#socketserver.BaseServer.handle_request) e o [`timeout`](https://docs.python.org/3/library/socketserver.html#socketserver.BaseServer.timeout) do servidor, usados pelo servidor do laboratório; O5 | Opcional, para ler o servidor fornecido |
| [signal — Python documentation](https://docs.python.org/3/library/signal.html) | Que o [`INT` só vira `KeyboardInterrupt` se o processo pai não o tiver alterado](https://docs.python.org/3/library/signal.html#general-rules) e que o Python executa os tratadores de sinal [mais tarde, na thread principal](https://docs.python.org/3/library/signal.html#execution-of-python-signal-handlers); O4 | Opcional |
| [socket.getaddrinfo — Python documentation](https://docs.python.org/3/library/socket.html#socket.getaddrinfo) | O que a observação de resolução de nomes do passo 7 imprime; O2 | Opcional |
| [RFC 6761, section 6.3 — IETF](https://www.rfc-editor.org/rfc/rfc6761#section-6.3) | Como os nomes `localhost` devem ser tratados pelas bibliotecas de resolução de nomes e podem ser tratados pelos aplicativos; O2 | Um padrão, não a descrição de um sistema específico |
| [ss(8) — Linux manual page](https://man7.org/linux/man-pages/man8/ss.8.html) | As opções `-l`, `-t` e `-n` da observação opcional dos sockets em escuta em Linux; O1 | Somente Linux. No macOS, use `man lsof` no seu próprio sistema |

As páginas de manual locais, como `man curl`, descrevem as versões instaladas no seu sistema; pressione `q` para sair do paginador. A revisão das fontes estabelece a intenção documentada, não que este laboratório é executado com sucesso no seu sistema.

## Laboratórios práticos

### Praticar: diagnosticar requisições ao seu próprio servidor local

**Objetivo:** iniciar um servidor fornecido na interface de loopback do seu próprio computador, confirmar a identidade e os endpoints dele e observar seis situações: uma requisição bem-sucedida, observações de nome e de endereço, um erro HTTP, um timeout depois da conexão, uma porta ocupada e uma falha ao conectar. Depois, encerrar o servidor com uma solicitação confirmada de `TERM` e verificar o resultado. Objetivos de aprendizagem: O1–O5.

Alguns blocos abaixo estão marcados como **infraestrutura do laboratório**. Eles criam arquivos fornecidos, exatamente como estão. A sintaxe deles não é avaliada, mas o módulo diz o que cada um cria e o que conferir. Todos os programas, auxiliares, mensagens e linhas `STOP` permanecem em inglês em todas as traduções, para que aquilo que você digita e vê corresponda ao que o módulo descreve.

O laboratório usa estes **rótulos de execução**: `net-1` para o servidor guiado e `net-2` para o exercício da porta ocupada, e depois `net-3`, `net-4` e assim por diante para qualquer novo servidor que você iniciar. Nunca reutilize um rótulo: cada inicialização recebe um rótulo novo e um novo par de arquivos de log.

#### 1. Inicie um shell de laboratório isolado

Comece no diretório pai pessoal que você escolheu para os pré-requisitos e execute `pwd -P` para confirmar a localização. Depois, inicie um shell filho, exatamente como nos pré-requisitos:

```sh
env ENV= HISTFILE= /bin/sh
```

Este shell é o seu **shell do laboratório**. Mantenha-o aberto até concluir o laboratório guiado: o servidor que você inicia é filho dele, somente este shell consegue confirmá-lo, e somente este shell pode enviar requisições a ele ou solicitar o encerramento dele. Se você o fechar, use [retomar uma sessão interrompida](#retomar-uma-sessão-interrompida).

No shell do laboratório, crie o laboratório e entre nele:

```sh
umask 077
set -C
unset lab_root
if mkdir ./network-connectivity-lab &&
   cd ./network-connectivity-lab &&
   lab_root=$(pwd -P); then
  printf 'Lab root: %s\n' "$lab_root"
  ls -ld .
else
  printf '%s\n' 'STOP: setup failed. Inspect the error before continuing.'
fi
```

**Ponto de verificação:** o caminho impresso termina em `/network-connectivity-lab`, e o modo começa com `drwx------`. Registre o caminho de forma privada. Se o nome já existir, não o apague para liberar o nome: use [retomar uma sessão interrompida](#retomar-uma-sessão-interrompida) se for o laboratório que você registrou, ou escolha outro diretório pai pessoal.

#### 2. Crie a estrutura e verifique as ferramentas

```sh
mkdir ./bin ./logs
ls -a .
command -v python3
printf 'python3 lookup status: %s\n' "$?"
command -v curl
printf 'curl lookup status: %s\n' "$?"
command -v ps
printf 'ps lookup status: %s\n' "$?"
ps -o pid,ppid,args -p "$$"
printf 'ps status: %s\n' "$?"
```

**Ponto de verificação:** a listagem mostra `bin` e `logs`. Cada `command -v` imprime um caminho, com status `0`. A linha do `ps` mostra um cabeçalho e uma linha para o seu shell do laboratório, com status `0`.

Se faltar alguma ferramenta, **pare**: não instale software nem altere o seu sistema por causa deste laboratório. Registre a limitação e continue apenas com os conceitos e as perguntas. Se mais tarde você preparar por conta própria, fora deste módulo, a ferramenta que falta, volte e recomece a partir do passo 1 com um laboratório novo, para que estas verificações sejam executadas de novo antes de qualquer passo posterior; o passo 1 recusa um nome de laboratório que já existe, então escolha outro diretório pai pessoal. Em seguida, verifique as versões:

```sh
python3 --version
printf 'python3 status: %s\n' "$?"
curl --version
printf 'curl status: %s\n' "$?"
```

**Ponto de verificação:** o Python imprime uma versão, como `Python 3.12.3`, e o `curl` imprime várias linhas, a primeira começando com `curl` e a versão dele. Registre as duas versões nas suas anotações. Se o Python informar uma versão anterior à 3.8, o servidor vai se recusar a iniciar; pare aqui. Se as suas versões forem mais antigas que a referência pretendida (Python 3.12, curl 8), você pode continuar, mas espere mais diferenças de redação e trate qualquer diferença em uma verificação de segurança como motivo para parar. No macOS, se `python3` abriu uma janela de diálogo em vez de imprimir uma versão, feche a janela e pare; instalar as ferramentas de desenvolvedor é uma decisão sua, fora deste módulo. Em qualquer dos casos, não tente contornar a verificação: preparar o seu computador é uma decisão à parte, tomada fora do laboratório, como explica [Os laboratórios não instalam nada](../../../start-here.pt-BR.md#os-laboratórios-não-instalam-nada). Se você a tomar, recomece a partir do passo 1 com um laboratório novo, como descrito acima, para que todas as verificações sejam executadas de novo.

#### 3. Crie os programas fornecidos

Os dois blocos a seguir são **infraestrutura do laboratório**. Execute cada um uma única vez, a partir da raiz do laboratório. Com `set -C` ativo, cada bloco se recusa a substituir um arquivo que já existe; se isso acontecer, não o execute de novo e use [retomar uma sessão interrompida](#retomar-uma-sessão-interrompida).

O primeiro bloco cria o `labserver.py`, o servidor. Leia o bloco de comentários dele: ele declara os argumentos, as respostas, o tempo de vida e os status de saída. O servidor não escreve nenhum arquivo, não inicia nenhum outro programa e nunca envia um sinal.

```sh
cat > ./bin/labserver.py <<'EOF'
#!/usr/bin/env python3
# labserver.py: supplied laboratory server for Network Connectivity Diagnosis.
# Usage: python3 ./bin/labserver.py LABEL PORT
#   LABEL is net-1 to net-99, or ch-1 to ch-99.
#   PORT is 0 (the system chooses a free port) or 1024 to 65535.
# It listens on 127.0.0.1 only, and holds a second port on 127.0.0.1 that it
# never accepts connections on ("reserved"). It answers GET requests:
#   /health  200 with its label and PID
#   /report  200 with ./data/report.txt (a regular file of at most 4096
#            bytes, not a symbolic link), otherwise 503
#   /slow    200 after a pause of 5 seconds
#   other    404
# It handles one request at a time. It writes no file, starts no program,
# and never sends a signal. Standard output: one startup line, one line per
# request, and a final "end:" line when it ends in an orderly way. Standard
# error: refusals, errors, and notes.
# Nominal lifetime: 1200 seconds of a monotonic clock, checked between
# requests at least once per second; it is not an exact deadline.
# Exit status: 0 lifetime reached; 2 refused (invalid invocation, Python
# older than 3.8, or a port that could not be used); 3 internal error;
# 5 stopped on request (TERM, HUP, or INT).
import errno
import http.server
import os
import re
import select
import signal
import socket
import socketserver
import stat
import sys
import time

LIFETIME = 1200
SLOW_PAUSE = 5
MAX_REPORT = 4096
HOST = "127.0.0.1"


def out(text):
    print("labserver: " + text, flush=True)


def err(text):
    print("labserver: " + text, file=sys.stderr, flush=True)


args = sys.argv[1:]
label_ok = (len(args) == 2 and
            re.fullmatch(r"(net|ch)-[1-9][0-9]?", args[0]) is not None)
port_ok = (len(args) == 2 and
           re.fullmatch(r"0|[1-9][0-9]{3,4}", args[1]) is not None and
           (args[1] == "0" or 1024 <= int(args[1]) <= 65535))
if not (label_ok and port_ok):
    err("refused: usage: python3 ./bin/labserver.py LABEL PORT "
        "(LABEL net-N or ch-N, PORT 0 or 1024-65535)")
    sys.exit(2)
LABEL = args[0]
PORT = int(args[1])
PID = os.getpid()
PREFIX = "label=%s" % LABEL
if sys.version_info < (3, 8):
    err("%s pid=%s refused: Python 3.8 or later is required" % (PREFIX, PID))
    sys.exit(2)

stop_signal = None


def request_stop(signum, frame):
    global stop_signal
    if stop_signal is None:
        stop_signal = signal.Signals(signum).name[3:]


def client_gone(conn):
    # True when the connection already reports end of input (the client
    # closed it or shut down its sending side) or an error. It cannot tell
    # whether the client could still receive a response.
    try:
        readable, _, _ = select.select([conn], [], [], 0)
        if not readable:
            return False
        return conn.recv(1, socket.MSG_PEEK) == b""
    except OSError:
        return True


def read_report():
    # O_NONBLOCK: opening a FIFO must not wait for a writer. The file type is
    # checked on the open descriptor before anything is read.
    try:
        fd = os.open("./data/report.txt",
                     os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    except OSError:
        return None
    try:
        info = os.fstat(fd)
        if not stat.S_ISREG(info.st_mode) or info.st_size > MAX_REPORT:
            return None
        data = os.read(fd, MAX_REPORT + 1)
        if len(data) > MAX_REPORT:
            return None
        return data
    except OSError:
        return None
    finally:
        os.close(fd)


class Handler(http.server.BaseHTTPRequestHandler):
    timeout = 10

    def version_string(self):
        return "labserver"

    def do_GET(self):
        path = self.path
        shown = path if re.fullmatch(r"/[A-Za-z0-9._-]{0,32}", path) else "(other path)"
        if path == "/health":
            status, body = 200, ("labserver ok %s pid=%s\n" % (PREFIX, PID)).encode()
        elif path == "/report":
            data = read_report()
            if data is None:
                err("%s error: report data missing or unusable: ./data/report.txt" % PREFIX)
                status, body = 503, b"report unavailable\n"
            else:
                status, body = 200, data
        elif path == "/slow":
            time.sleep(SLOW_PAUSE)
            status, body = 200, b"slow response\n"
        else:
            status, body = 404, b"not found\n"
        if client_gone(self.connection):
            outcome = "not written: the connection reported end of input or an error"
        else:
            try:
                self.send_response(status)
                self.send_header("Content-Type", "text/plain; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
                outcome = "written"
            except OSError:
                outcome = "write failed: connection error"
        out("%s request: GET %s -> %s %s" % (PREFIX, shown, status, outcome))

    def log_request(self, code="-", size="-"):
        pass

    def log_message(self, format, *args):
        err("%s note: a request was rejected, malformed, or timed out" % PREFIX)


class LabServer(socketserver.TCPServer):
    allow_reuse_address = False

    def handle_error(self, request, client_address):
        err("%s error: a request could not be handled" % PREFIX)


signal.signal(signal.SIGTERM, request_stop)
signal.signal(signal.SIGHUP, request_stop)
try:
    server = LabServer((HOST, PORT), Handler)
except OSError as e:
    if e.errno == errno.EADDRINUSE:
        reason = "address already in use"
    elif e.errno in (errno.EACCES, errno.EPERM):
        reason = "permission denied"
    else:
        reason = "could not listen (errno %s)" % e.errno
    err("%s pid=%s refused: %s: %s:%s" % (PREFIX, PID, reason, HOST, PORT))
    sys.exit(2)
try:
    reserved = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    reserved.bind((HOST, 0))
except OSError as e:
    server.server_close()
    err("%s pid=%s refused: could not reserve a port (errno %s)" % (PREFIX, PID, e.errno))
    sys.exit(2)

server.timeout = 1
status = 3
ending = "failed (internal error)"
try:
    out("%s pid=%s listening=%s:%s reserved=%s:%s" % (
        PREFIX, PID, HOST, server.server_address[1], HOST, reserved.getsockname()[1]))
    deadline = time.monotonic() + LIFETIME
    while stop_signal is None and time.monotonic() < deadline:
        server.handle_request()
    if stop_signal is None:
        status, ending = 0, "lifetime limit reached"
    else:
        status, ending = 5, "stopped on request (%s)" % stop_signal
except KeyboardInterrupt:
    status, ending = 5, "stopped on request (INT)"
except Exception:
    err("%s error: internal error" % PREFIX)
finally:
    server.server_close()
    reserved.close()
    try:
        out("%s end: %s" % (PREFIX, ending))
    except Exception:
        pass
sys.exit(status)
EOF
```

O segundo bloco cria o `server-state.sh`, o auxiliar somente de leitura. Ele nunca envia um sinal, nunca se conecta a nenhuma porta e nunca altera um arquivo. Ele funciona como os dois auxiliares do pré-requisito combinados:

- `sh ./bin/server-state.sh LABEL` lê os dois logs do rótulo e observa com `ps` o PID registrado. Ele imprime as evidências que usou e um veredito: `ACTIVE` (status `1`), `ENDED` (status `0`), `NOT STARTED` (status `0`) ou `UNRESOLVED` (status `2`). O bloco de comentários dele define cada veredito. `ACTIVE` descreve o **processo**; não é uma afirmação de que alguma coisa está em escuta.
- `sh ./bin/server-state.sh LABEL PID SHELL-PID PORT` dá o mesmo veredito e depois imprime `CONFIRMED` (status `0`) somente se o servidor estiver `ACTIVE`, se `PID` for o PID da linha de inicialização dele, se o shell `SHELL-PID` for o pai dele e se `PORT` for uma das duas portas da linha de inicialização dele. Caso contrário, imprime `NOT CONFIRMED` e o motivo (status `1`). O laboratório usa esta forma antes de toda requisição e antes da solicitação `TERM`.

```sh
cat > ./bin/server-state.sh <<'EOF'
#!/bin/sh
# server-state.sh: supplied laboratory helper. It only reads and observes.
# It never sends a signal, never connects to any port, and never creates,
# changes, or removes a file.
# Usage: sh BIN/server-state.sh LABEL
#        sh BIN/server-state.sh LABEL PID SHELL-PID PORT
# Run it from the directory that contains ./logs. It reads ./logs/LABEL.out
# and ./logs/LABEL.err and observes, with ps, the PID recorded there.
# With one argument it prints the evidence it used and one verdict:
#   ENDED (0)        the output log ends with a final "end:" line, and a
#                    working ps shows no process, or only a terminated
#                    (defunct) one, at the recorded PID
#   NOT STARTED (0)  the server wrote no startup line, its error log starts
#                    with its refusal and PID, and a working ps shows no
#                    process, or only a defunct one, at that PID
#   ACTIVE (1)       the log has a startup line and no final line, and a
#                    process with the recorded PID runs the expected command
#   UNRESOLVED (2)   anything else: evidence missing, unreadable, malformed,
#                    or contradictory, or ps did not work
# With four arguments it then answers one question: may the shell SHELL-PID
# send a request to 127.0.0.1:PORT, or request TERM for PID? It prints
# CONFIRMED (status 0) only when the verdict is ACTIVE, PID is the PID in the
# startup line, ps reports SHELL-PID as the parent of PID, and PORT is one of
# the two ports in the startup line. Otherwise NOT CONFIRMED (status 1).
# A wrong number of arguments prints UNRESOLVED and NOT CONFIRMED (status 2).
# Its checks and a later request or signal are separate actions, not one
# atomic step.

nl='
'

say() {
  printf '%s\n' "$1"
}

valid_number() {
  case "$1" in
    '' | *[!0-9]* | 0* | ??????????*) return 1 ;;
  esac
  return 0
}

# assess sets verdict to ACTIVE, ENDED, NOT STARTED, or UNRESOLVED.
assess() {
  verdict=UNRESOLVED
  case "$label" in
    net-[1-9] | net-[1-9][0-9]) bin=./bin ;;
    ch-[1-9] | ch-[1-9][0-9]) bin=../bin ;;
    *) say "server-state: invalid label: $label"; return ;;
  esac
  out=./logs/$label.out
  err=./logs/$label.err
  if test -h "$out" || test ! -f "$out" || test -h "$err" || test ! -f "$err"; then
    say "Logs: $out or $err is missing or not a regular file."
    return
  fi
  first=$(head -n 1 "$out") || { say 'Logs: the output log could not be read.'; return; }
  last=$(tail -n 1 "$out") || { say 'Logs: the output log could not be read.'; return; }
  errfirst=$(head -n 1 "$err") || { say 'Logs: the error log could not be read.'; return; }

  case "$first" in
    "labserver: label=$label pid="*" listening=127.0.0.1:"*" reserved=127.0.0.1:"*)
      started=yes
      rest=${first#"labserver: label=$label pid="}
      pid=${rest%%" "*}
      rest=${rest#"$pid listening=127.0.0.1:"}
      lport=${rest%%" "*}
      rport=${rest#"$lport reserved=127.0.0.1:"}
      if ! valid_number "$pid" || ! valid_number "$lport" ||
         ! valid_number "$rport" || test "$lport" -gt 65535 ||
         test "$rport" -gt 65535 ||
         test "$first" != "labserver: label=$label pid=$pid listening=127.0.0.1:$lport reserved=127.0.0.1:$rport"; then
        say "Logs: malformed startup line: $first"
        return
      fi
      ;;
    '')
      started=no
      if test -s "$out"; then
        say 'Logs: the output log starts with an empty line.'
        return
      fi
      rest=${errfirst#"labserver: label=$label pid="}
      pid=${rest%%" "*}
      case "$errfirst" in
        "labserver: label=$label pid=$pid refused: "?*) ;;
        *)
          say 'Logs: no startup line and no recorded refusal. A start may still be in progress, or it failed without a record.'
          return
          ;;
      esac
      if ! valid_number "$pid"; then
        say 'Error log: the refusal has no valid PID.'
        return
      fi
      lport=${errfirst##*" 127.0.0.1:"}
      valid_number "$lport" || lport=0
      say "Error log: $errfirst"
      ;;
    *)
      say "Logs: unrecognized first line: $first"
      return
      ;;
  esac
  case "$last" in
    "labserver: label=$label end: "?*) complete=yes ;;
    *) complete=no ;;
  esac
  if test "$started" = yes; then
    say "Startup line: $first"
    say "Last line:    $last"
    say "Recorded PID: $pid (recorded at startup; it may not be current)"
  fi

  # Check that ps works by observing this helper's own process.
  self=$(ps -o pid= -p "$$")
  self_status=$?
  case "$self" in
    '' | *[![:digit:][:blank:]]*) self_ok=no ;;
    *) self_ok=yes ;;
  esac
  if test "$self_status" -ne 0 || test "$self_ok" = no || test "$self" -ne "$$"; then
    say 'Inspection: ps could not observe this helper, so its results cannot be trusted.'
    return
  fi

  args=$(ps -o args= -p "$pid")
  ps_status=$?
  if test "$ps_status" -eq 0 && test -n "$args"; then
    say "Process $pid command: $args"
    match=no
    case "$args" in
      *"$nl"* | [[:blank:]]*) ;;
      *)
        for tail in "$bin/labserver.py $label 0" "$bin/labserver.py $label $lport"; do
          case "$args" in
            *" $tail")
              interp=${args%" $tail"}
              case "$interp" in
                *[[:blank:]]*) ;;
                python3 | python3.[0-9] | python3.[0-9][0-9] | /*/python3 | \
                /*/python3.[0-9] | /*/python3.[0-9][0-9] | /*/Python) match=yes ;;
              esac
              ;;
          esac
        done
        ;;
    esac
    if test "$match" = yes; then
      if test "$started" = yes && test "$complete" = no; then
        say 'Observation: a process with the recorded PID runs the expected server command.'
        verdict=ACTIVE
        return
      fi
      say 'Observation: the expected command still runs, but the log already records an end or a refusal; the server may be ending now.'
      return
    fi
    case "$args" in
      *'<defunct>'*) say 'Observation: the process with the recorded PID has terminated (defunct).' ;;
      *)
        say 'Inspection: the recorded PID shows another command, or an incomplete one; this helper cannot tell which.'
        return
        ;;
    esac
  elif test "$ps_status" -ne 0 && test -z "$args"; then
    say 'Observation: a working ps shows no process with the recorded PID.'
  else
    say "Inspection: ps returned status $ps_status and output \"$args\"; the result is ambiguous."
    return
  fi
  if test "$started" = no; then
    verdict='NOT STARTED'
  elif test "$complete" = yes; then
    verdict=ENDED
  else
    say 'Logs: no final "end:" line. The server may have ended abruptly, or its log is incomplete.'
  fi
}

verdict_status() {
  case "$verdict" in
    ACTIVE) return 1 ;;
    ENDED | 'NOT STARTED') return 0 ;;
  esac
  return 2
}

not_confirmed() {
  say "NOT CONFIRMED: $1"
  exit 1
}

if test "$#" -eq 1; then
  label=$1
  assess
  say "VERDICT: $verdict"
  verdict_status
  exit "$?"
fi
if test "$#" -ne 4; then
  say 'server-state: usage: sh BIN/server-state.sh LABEL [PID SHELL-PID PORT]'
  say 'VERDICT: UNRESOLVED'
  say 'NOT CONFIRMED: usage error'
  exit 2
fi
label=$1
want_pid=$2
shell_pid=$3
want_port=$4
valid_number "$want_pid" || not_confirmed "not a positive decimal process ID: '$want_pid'"
valid_number "$shell_pid" || not_confirmed "not a positive decimal shell PID: '$shell_pid'"
valid_number "$want_port" || not_confirmed "not a valid port number: '$want_port'"
assess
say "VERDICT: $verdict"
if test "$verdict" != ACTIVE; then
  not_confirmed "$label is not ACTIVE"
fi
if test "$want_pid" != "$pid"; then
  not_confirmed "the startup line of $label records PID $pid, not $want_pid"
fi
if test "$want_port" != "$lport" && test "$want_port" != "$rport"; then
  not_confirmed "port $want_port is not recorded in the startup line of $label"
fi
ppid=$(ps -o ppid= -p "$pid")
ppid_status=$?
case "$ppid" in
  '' | *[![:digit:][:blank:]]*) not_confirmed "ps did not report a parent PID (status $ppid_status)" ;;
esac
if test "$ppid_status" -ne 0; then
  not_confirmed "ps returned status $ppid_status"
fi
if test "$ppid" -ne "$shell_pid"; then
  not_confirmed "the parent of $pid is not shell $shell_pid"
fi
say "CONFIRMED: PID $pid is the active $label server started by shell $shell_pid; port $want_port is recorded in its startup line."
exit 0
EOF
ls -a ./bin ./logs
```

**Ponto de verificação:** `bin` contém `labserver.py` e `server-state.sh`; `logs` está vazio. Você executa os programas com `python3 ./bin/labserver.py` e `sh ./bin/server-state.sh`, que só precisam de permissão de leitura; portanto, nenhum `chmod` é necessário.

#### 4. Leia e preveja

Ainda não há nada em execução; leve o tempo que precisar. Leia os dois programas com `cat`. Você não precisa entender cada linha; os blocos de comentários declaram os contratos, e as linhas do servidor que contêm `out(` ou `err(` mostram todas as mensagens que ele pode escrever. Depois, anote as suas previsões:

- Em qual endereço o servidor vai escutar, e como você vai descobrir a porta dele?
- O que o `curl` vai informar para `/health`, para um caminho que não existe e para `/slow` com um limite de dois segundos?
- O que acontece se um segundo servidor pedir uma porta que o primeiro já ocupa?
- O que uma requisição à porta `reserved` do servidor vai produzir, e por quê?
- A qual camada cada previsão diz respeito?

#### 5. Inicie o servidor e confirme os endpoints dele

**Antes de executar este bloco, leia uma vez os passos 5 a 12.** O servidor roda por cerca de 20 minutos. Nenhum passo exige pressa e, se o servidor terminar antes, o módulo diz como continuar.

```sh
srv_label=net-1
unset srv_pid port rport
if test -e "./logs/$srv_label.out" || test -e "./logs/$srv_label.err"; then
  printf 'STOP: logs for %s already exist. Use the next unused label.\n' "$srv_label"
else
  python3 ./bin/labserver.py "$srv_label" 0 >"./logs/$srv_label.out" 2>"./logs/$srv_label.err" &
  srv_pid=$!
  printf 'Started %s in the background. Recorded PID: %s\n' "$srv_label" "$srv_pid"
fi
```

O servidor é iniciado com a porta `0`; assim, o sistema operacional escolhe uma porta livre. Agora olhe as evidências:

```sh
sleep 1
cat "./logs/$srv_label.out"
cat "./logs/$srv_label.err"
sh ./bin/server-state.sh "$srv_label"
printf 'server-state status: %s\n' "$?"
```

**Resultado esperado:** o log de saída tem uma linha, `labserver: label=net-1 pid=P listening=127.0.0.1:N reserved=127.0.0.1:M`, em que `P` é igual ao PID registrado e `N` e `M` são dois números diferentes, escolhidos pelo sistema. O log de erro está vazio. O auxiliar imprime a linha de inicialização, o PID registrado, `Process P command:` seguido de um comando que termina em `./bin/labserver.py net-1 0`, e `VERDICT: ACTIVE` com status `1`.

O texto antes de `./bin/labserver.py` é o interpretador Python como o sistema o informa: normalmente `python3`, às vezes um caminho completo. O auxiliar só aceita ali uma única palavra que indique um interpretador Python 3, e somente em conjunto com as outras evidências.

Se o auxiliar imprimir `UNRESOLVED` porque os logs ainda estão vazios, espere dois segundos e execute as cinco linhas mais uma vez. Depois, aja conforme o veredito:

- `ACTIVE`: continue.
- `NOT STARTED` ou `ENDED`: nenhum servidor com este rótulo está em execução. Leia o log de erro. Corrija somente o que ele indica e que você consegue explicar e, então, faça uma nova tentativa alterando apenas a primeira linha do bloco de inicialização para o próximo rótulo ainda não usado, como `srv_label=net-3`.
- `UNRESOLVED`: não envie nenhuma requisição, não inicie nada e não apague nada. Veja [resultados inesperados](#resultados-inesperados).

**Execute o bloco de inicialização uma única vez por rótulo.** A segunda linha dele limpa `srv_pid`, `port` e `rport` antes de verificar se já existem logs. Se você o executar de novo por engano com o mesmo rótulo, ele imprime `STOP: logs for net-1 already exist. Use the next unused label.` e não inicia nada, mas o seu shell já esqueceu o PID e as portas registrados do servidor que continua em execução. Eles não podem ser restaurados: o PID impresso antes, a linha de inicialização e uma listagem de processos não são o registro original de `$!`, e o módulo nunca aceita um PID redigitado para uma confirmação ou um sinal. Trate esse servidor como se você tivesse perdido o shell dele: não envie a ele mais nenhuma requisição nem nenhum sinal, observe-o com `sh ./bin/server-state.sh net-1`, inicie um novo servidor com o próximo rótulo ainda não usado e continue com ele. O servidor antigo termina sozinho, normalmente logo depois do tempo de vida nominal dele, sujeito às [limitações descritas acima](#o-servidor-do-laboratório-e-seu-tempo-de-vida); a limpeza espera até que o veredito dele seja `ENDED`, como na linha `ACTIVE` de [retomar uma sessão interrompida](#retomar-uma-sessão-interrompida). O mesmo vale para o bloco de inicialização do desafio e para `ch_pid`.

**Registre os endpoints por conta própria.** Leia `N` e `M` na linha de inicialização. Digite duas atribuições no shell do laboratório, com os seus números no lugar destes exemplos e sem espaços:

```text
port=41234
rport=41235
```

São apenas exemplos; os seus números serão outros. Depois, confirme os dois valores contra o registro do servidor:

```sh
sh ./bin/server-state.sh "$srv_label" "$srv_pid" "$$" "$port"
printf 'confirmation status: %s\n' "$?"
sh ./bin/server-state.sh "$srv_label" "$srv_pid" "$$" "$rport"
printf 'confirmation status: %s\n' "$?"
```

**Ponto de verificação:** as duas confirmações terminam com `CONFIRMED: PID P is the active net-1 server started by shell S; port ... is recorded in its startup line.` e status `0`. Se alguma imprimir `NOT CONFIRMED: port ... is not recorded`, você digitou um número errado: digite a atribuição de novo e repita este bloco. Qualquer outro motivo de `NOT CONFIRMED` significa parar e inspecionar. Anote o rótulo, o PID, as duas portas e o horário.

#### 6. Uma requisição bem-sucedida

Toda requisição deste laboratório é enviada por um bloco com o mesmo formato: primeiro o auxiliar confirma o endpoint, e o `curl` só roda se ele confirmar.

Antes de executá-lo, mostre o log de saída com `cat "./logs/$srv_label.out"` e conte as linhas `request:` dele. Neste momento não há nenhuma: o log contém apenas a linha de inicialização.

```sh
if sh ./bin/server-state.sh "$srv_label" "$srv_pid" "$$" "$port"; then
  curl -q --noproxy '*' -sS --connect-timeout 3 --max-time 5 \
    -w '\nHTTP code: %{http_code}\n' "http://127.0.0.1:$port/health"
  printf 'curl status: %s\n' "$?"
else
  printf '%s\n' 'STOP: endpoint not confirmed. No request was sent.'
fi
tail -n 1 "./logs/$srv_label.out"
```

**Resultado esperado:** depois da confirmação, o corpo `labserver ok label=net-1 pid=P` com o seu PID, e então `HTTP code: 200` e `curl status: 0`. A última linha do log do servidor é `labserver: label=net-1 request: GET /health -> 200 written`. Mostre o log inteiro de novo com `cat`: agora ele tem exatamente uma linha `request:`. Guarde essa contagem; as próximas requisições a `/health` deixam linhas com o mesmo texto, e só uma contagem que aumenta permite distingui-las.

Registre o que cada evidência estabelece. O cliente recebeu uma resposta HTTP com status `200` (lado do cliente). O log do servidor ganhou uma linha nova para esta requisição, registrando que ele entregou a resposta ao sistema (lado do servidor). O corpo indica o seu rótulo e o seu PID, que a documentação de `/health` diz que ele inclui. Com a confirmação feita antes da requisição, essas evidências concordam em que a resposta veio do seu servidor. Juntas, elas mostram que este cliente e o seu servidor se comunicaram pelo loopback. Elas não mostram que os outros caminhos funcionam nem que algum outro computador consegue alcançar o servidor; não consegue, porque ele escuta somente no loopback.

#### 7. Observações de nome e de endereço

Primeiro, observe como **um programa** resolve o nome `localhost` no seu computador. Este bloco consulta, por meio do Python, a biblioteca de resolução de nomes do sistema. Ele não se conecta a nada.

```sh
python3 -c 'import socket
for info in socket.getaddrinfo("localhost", None, type=socket.SOCK_STREAM):
    print("localhost resolves to", info[4][0])'
printf 'resolution status: %s\n' "$?"
```

**Resultado esperado:** uma ou mais linhas, como `localhost resolves to ::1` e `localhost resolves to 127.0.0.1`, em uma ordem que depende do seu sistema, e status `0`. Em um computador configurado corretamente, a resposta para `localhost` vem da configuração local, e nenhum servidor de nomes é consultado; este laboratório não verifica isso no seu sistema. Compare a lista com a linha de inicialização: o servidor escuta somente em `127.0.0.1`, não em `::1`. Um cliente que tentasse `::1` primeiro falharia nesse endereço antes de tentar `127.0.0.1`. Se a lista contiver algum endereço que não comece com `127.` e não seja `::1`, registre-o, não se conecte a ele e continue: o seu sistema resolve `localhost` de um jeito incomum, o que vale a pena saber, mas não afeta os passos restantes.

Segundo, envie uma requisição que **dá o nome** do host, mas usa um endereço que **você fornece**:

```sh
if sh ./bin/server-state.sh "$srv_label" "$srv_pid" "$$" "$port"; then
  curl -q --noproxy '*' -sS -v --connect-timeout 3 --max-time 5 \
    --resolve "localhost:$port:127.0.0.1" \
    -w '\nHTTP code: %{http_code}\n' "http://localhost:$port/health"
  printf 'curl status: %s\n' "$?"
else
  printf '%s\n' 'STOP: endpoint not confirmed. No request was sent.'
fi
```

`--resolve localhost:PORT:127.0.0.1` diz ao `curl` para usar `127.0.0.1` para `localhost` naquela porta, em vez de resolver o nome. Isso garante que esta requisição vá somente para o endpoint do seu servidor, não importa o que o resolvedor do seu sistema responderia.

**Resultado esperado:** entre as linhas da saída detalhada, uma que diz que o mapeamento para `localhost` foi adicionado (a redação varia conforme a versão), uma linha dizendo que foi feita uma conexão com `localhost`, em `127.0.0.1`, na sua porta (com o curl 8.5.0, `* Connected to localhost (127.0.0.1) port N`; outras versões usam outra redação ou podem omiti-la), linhas enviadas que começam com `>`, entre elas `> Host: localhost:N`, linhas recebidas que começam com `<`, entre elas `< HTTP/1.0 200 OK`, o corpo, `HTTP code: 200` e `curl status: 0`.

Este bloco não imprime o log do servidor; por isso, mostre-o você com `cat "./logs/$srv_label.out"` e conte as linhas `request:` dele. Há uma a mais do que depois do passo 6, e a linha acrescentada, `labserver: label=net-1 request: GET /health -> 200 written`, tem exatamente o mesmo texto da linha do passo 6, que também é o que a `Last line:` do auxiliar mostrou antes desta requisição. O texto idêntico não faz dela uma linha antiga: a contagem maior mostra que o servidor registrou uma nova requisição. Se a contagem não aumentou, trate a resposta como evidência ausente ou contraditória, como descrito em [portas ocupadas e respostas de origem inesperada](#portas-ocupadas-e-respostas-de-origem-inesperada).

Registre três fatos separados: a URL continha um **nome**; o endereço que o `curl` usou veio do **seu mapeamento**, não da resolução de nomes; a requisição, mesmo assim, levou o nome na linha `Host`. Somente a observação feita com o Python é evidência de como um nome resolve, e somente para aquele programa, naquele momento.

**Observação opcional dos sockets em escuta,** não exigida para a conclusão. No Linux, `ss -ltn` lista os sockets TCP que estão em escuta (`-l`, `-t`) com as portas em formato numérico (`-n`). No macOS, `lsof -nP -iTCP -sTCP:LISTEN` lista os sockets TCP em escuta dos seus próprios processos. Qualquer uma das duas ferramentas pode não estar instalada; não a instale. Procure `127.0.0.1` com a sua porta `N` e repare que a porta `reserved`, `M`, **não** aparece na lista: ela está ocupada, mas não em escuta. Apenas leia a lista. Uma listagem mostra que algum socket está em escuta em um endpoint; sem informações de processo que você consiga confirmar, ela não mostra qual programa é o dono dele, e nunca mostra que a aplicação funciona. Nunca escolha, a partir de uma listagem, um processo para enviar um sinal.

#### 8. Uma resposta de erro HTTP

```sh
if sh ./bin/server-state.sh "$srv_label" "$srv_pid" "$$" "$port"; then
  curl -q --noproxy '*' -sS --connect-timeout 3 --max-time 5 \
    -w '\nHTTP code: %{http_code}\n' "http://127.0.0.1:$port/reports"
  printf 'curl status: %s\n' "$?"
else
  printf '%s\n' 'STOP: endpoint not confirmed. No request was sent.'
fi
tail -n 1 "./logs/$srv_label.out"
```

**Resultado esperado:** o corpo `not found`, `HTTP code: 404` e `curl status: 0`. O log do servidor termina com `labserver: label=net-1 request: GET /reports -> 404 written`.

O caminho `/reports` não existe; o caminho do servidor é `/report`. O transporte funcionou: a conexão foi estabelecida e uma resposta HTTP chegou; por isso, o `curl` informa status `0`. A aplicação respondeu que não tem esse recurso. Um firewall, um problema de resolução de nomes ou um servidor parado não produziriam um `404` vindo do seu servidor. A correção proporcional é corrigir a requisição, não a rede. Repare também no que o status `0` não mostra: ele não é uma declaração de que a aplicação está saudável.

O corpo `not found` não contém rótulo nem PID, e nenhum dos dois é esperado: somente `/health` os inclui. O que liga esta resposta ao seu servidor é a confirmação feita antes da requisição, junto com a nova linha `request:` para `/reports` com `404`. Este é um erro esperado da camada de aplicação, não uma resposta de origem inesperada.

#### 9. Um timeout depois de estabelecida a conexão

O caminho `/slow` responde depois de cinco segundos. Este bloco permite apenas dois:

```sh
if sh ./bin/server-state.sh "$srv_label" "$srv_pid" "$$" "$port"; then
  curl -q --noproxy '*' -sS -v --connect-timeout 3 --max-time 2 \
    -w '\nHTTP code: %{http_code}\n' "http://127.0.0.1:$port/slow"
  printf 'curl status: %s\n' "$?"
else
  printf '%s\n' 'STOP: endpoint not confirmed. No request was sent.'
fi
```

**Falha intencional esperada:** a requisição enviada (`> GET /slow` e as outras linhas que começam com `>`) e então, depois de cerca de dois segundos, uma mensagem de erro dizendo que a operação atingiu o tempo limite com 0 bytes recebidos (a redação varia), `HTTP code: 000` e `curl status: 28`. Com o curl 8.5.0, uma linha que começa com `* Connected to 127.0.0.1` também aparece antes da requisição; a sua versão pode usar outra redação ou omiti-la.

Agora espere o servidor terminar a pausa dele e leia o registro que ele fez:

```sh
sleep 6
tail -n 1 "./logs/$srv_label.out"
```

**Resultado esperado:** `labserver: label=net-1 request: GET /slow -> 200 not written: the connection reported end of input or an error`.

Separe os fatos. A conexão **foi** estabelecida; o tempo limite foi atingido **depois** disso, durante a espera por uma resposta. O `28`, sozinho, não teria dito isso a você; as linhas enviadas, com `>`, disseram, porque o `curl` só envia uma requisição em uma conexão estabelecida. `000` significa que o `curl` não tinha nenhum código de status HTTP; nenhum servidor enviou `000` e, sem resposta HTTP, não há corpo nem autor de resposta para identificar. No lado do servidor, `200` é o status que o servidor **pretendia** enviar; o cliente nunca o observou. Logo antes de escrever, o servidor descobriu que a conexão informava fim de entrada, que é o que ele vê quando um cliente fecha a conexão ou encerra o lado de envio dele; por isso, não tentou escrever. Só com isso, o servidor não consegue saber se o cliente ainda poderia ter recebido uma resposta; aqui, você sabe pelo `curl` que ele já tinha desistido. Nada disso é evidência de um firewall. As respostas proporcionais são permitir um limite maior quando uma resposta lenta é esperada ou investigar a lentidão do servidor com evidências do lado do servidor. Nunca tente de novo sem um limite.

#### 10. Uma porta ocupada

**Falha intencional esperada.** Este bloco inicia um segundo servidor, `net-2`, pedindo exatamente a porta que o `net-1` ocupa. Antes, ele confirma que o ocupante é o seu próprio `net-1`; assim, a colisão é controlada:

```sh
unset net2_pid
if test -e ./logs/net-2.out || test -e ./logs/net-2.err; then
  printf '%s\n' 'STOP: logs for net-2 already exist. Use the next unused label.'
elif sh ./bin/server-state.sh "$srv_label" "$srv_pid" "$$" "$port"; then
  python3 ./bin/labserver.py net-2 "$port" >./logs/net-2.out 2>./logs/net-2.err &
  net2_pid=$!
  printf 'Started net-2 in the background. Recorded PID: %s\n' "$net2_pid"
else
  printf '%s\n' 'STOP: the occupant is not confirmed as your server. net-2 was not started.'
fi
```

Depois, observe:

```sh
sleep 1
cat ./logs/net-2.out
cat ./logs/net-2.err
sh ./bin/server-state.sh net-2
printf 'server-state status: %s\n' "$?"
```

**Resultado esperado:** `net-2.out` está vazio. `net-2.err` contém `labserver: label=net-2 pid=Q refused: address already in use: 127.0.0.1:N`, em que `Q` é igual a `net2_pid` e `N` é a sua `port`. O auxiliar imprime a recusa, observa que um `ps` que funciona não mostra nenhum processo em `Q` (ou apenas um processo já terminado, defunct) e imprime `VERDICT: NOT STARTED` com status `0`. Se ele imprimir `UNRESOLVED` porque a recusa ainda não foi escrita ou porque o processo ainda está saindo, espere dois segundos e execute o bloco mais uma vez.

O seu shell também pode imprimir um **aviso de término de job** para o `net-2` antes de um prompt posterior, por exemplo `[2] + Done(2)` seguido do comando dele; o formato varia entre shells. É o relato do próprio shell de que um job em segundo plano terminou, às vezes com o status de saída dele, aqui `2`, por causa da recusa. Ele concorda com o auxiliar, mas nunca substitui o veredito dele. Um aviso parecido, como `[1] + Done(5)` seguido do comando, pode aparecer depois que o `net-1` termina, no passo 12, e para o `ch-1`, no desafio.

O auxiliar só diz `NOT STARTED` quando **três** coisas concordam: não há linha de inicialização, o log de erro começa com uma recusa que indica o PID dela, e esse PID não está mais executando o servidor. Um log vazio, sozinho, nunca bastaria, porque uma inicialização ainda pode estar em andamento.

Agora mostre que o ocupante não foi perturbado, repetindo o bloco do [passo 6](#6-uma-requisição-bem-sucedida). **Ponto de verificação:** `HTTP code: 200` com `label=net-1` e o mesmo PID de antes, e mais uma linha `request:` no log do `net-1`, com o mesmo texto das linhas anteriores de `/health`.

**A resposta segura a uma porta ocupada.** Aqui, as evidências mostram que o ocupante é o seu próprio `net-1`; portanto, a colisão está totalmente explicada. Em uma situação real, o ocupante pode ser qualquer coisa. Nunca o encerre para liberar a porta e nunca o escolha a partir de uma listagem. Em vez disso, use a porta `0` e um rótulo novo, como fazem todas as outras inicializações deste laboratório. Se, em vez disso, o `net-2` foi informado como `ACTIVE`, o seu sistema permitiu um segundo socket em escuta no mesmo endpoint, o que este laboratório não espera: não envie mais requisições, encerre o `net-2` com o bloco do [passo 12](#12-solicite-o-encerramento-e-verifique), depois de substituir `"$srv_label" "$srv_pid"` por `net-2 "$net2_pid"` e `"$port"` pela porta em que o `net-2` escuta, e peça ajuda.

#### 11. Falha ao conectar

A porta `reserved`, `M`, pertence ao seu servidor, que a ocupa sem aceitar conexões. Ela é, portanto, um endpoint seu em que nenhum serviço aceita conexões, o que torna seguro tentar:

```sh
if sh ./bin/server-state.sh "$srv_label" "$srv_pid" "$$" "$rport"; then
  curl -q --noproxy '*' -sS -v --connect-timeout 3 --max-time 5 \
    -w '\nHTTP code: %{http_code}\n' "http://127.0.0.1:$rport/health"
  printf 'curl status: %s\n' "$?"
else
  printf '%s\n' 'STOP: endpoint not confirmed. No request was sent.'
fi
tail -n 1 "./logs/$srv_label.out"
```

**Falha intencional esperada:** linhas da saída detalhada que mostram uma tentativa de conexão a `127.0.0.1` na porta `M` e, em seguida, uma falha ao conectar. A forma dela depende do seu sistema operacional:

- **No Linux:** quase imediatamente, uma falha que normalmente menciona **Connection refused** (conexão recusada; a redação varia), e `curl status: 7`.
- **No macOS:** depois de cerca de três segundos, que é o tempo limite de conexão, uma falha que diz que a tentativa atingiu o tempo limite, e `curl status: 28`. Com o curl 8.7.1, a mensagem foi `Failed to connect to 127.0.0.1 port M after 3006 ms: Timeout was reached`, com a sua própria porta no lugar de `M`; a redação varia.

Nas duas formas, não há nenhuma linha dizendo que uma conexão foi feita, não há linhas enviadas que começam com `>`, e o `curl` imprime `HTTP code: 000`. A última linha do log do servidor não mudou: continua sendo a requisição a `/health` do passo 10, e o número de linhas `request:` é o mesmo de antes. Uma nova linha no log, ou qualquer resposta HTTP vinda desta porta, seria evidência contraditória; veja [resultados inesperados](#resultados-inesperados).

Separe os fatos. O status `7` diz apenas que o `curl` não conseguiu conectar; a saída detalhada acrescenta que a tentativa foi recusada imediatamente, o que, no seu próprio computador, é compatível com não haver nenhum socket aceitando conexões naquele endpoint. O status `28` diz apenas que um tempo limite foi atingido. Aqui, a saída detalhada não mostra linhas enviadas com `>` nem uma linha dizendo que uma conexão foi feita; portanto, o limite atingido foi o de conexão: este é um [timeout durante a conexão](#timeouts), diferente do passo 9, em que a requisição foi enviada primeiro. Nos dois casos, nenhuma conexão foi estabelecida. Nenhuma requisição HTTP foi enviada; portanto, o servidor não tem nada a registrar. O servidor está `ACTIVE` e ocupa esta porta; logo, “o servidor caiu” está errado, e “porta em uso” não significava “aceitando conexões”. Nem uma recusa nem este timeout são evidência de um firewall aqui: as evidências ficam totalmente explicadas sem um. De modo geral, um firewall pode fazer com que tentativas de conexão sejam recusadas ou terminem em timeout; por isso, uma recusa ou um timeout, sozinhos, nunca identificam o motivo.

Repare no que você **não** fez: você não tentou outras portas para encontrar uma que respondesse. A linha de inicialização do servidor é a única fonte dos endpoints dele.

#### 12. Solicite o encerramento e verifique

O servidor não é mais necessário para o laboratório guiado. Encerrar o seu próprio servidor do laboratório quando você não precisa mais dele é um passo final normal, e pratica, em um serviço de rede, o procedimento de `TERM` confirmado do pré-requisito. **Depois deste passo, não envie mais nenhuma requisição a nenhuma das duas portas dele**: assim que ele termina, elas deixam de ser suas.

```sh
if sh ./bin/server-state.sh "$srv_label" "$srv_pid" "$$" "$port"; then
  kill -s TERM "$srv_pid"
  kill_status=$?
  if test "$kill_status" -eq 0; then
    printf 'TERM request accepted for PID %s. Termination is not yet observed.\n' "$srv_pid"
  else
    printf 'STOP: the TERM request failed with status %s. Do not retry. Observe only.\n' "$kill_status"
  fi
else
  printf '%s\n' 'STOP: target not confirmed. No signal was sent.'
fi
```

**Ponto de verificação:** `CONFIRMED: ...` seguido de `TERM request accepted for PID ... Termination is not yet observed.` Se, em vez disso, aparecer uma linha `STOP`, não repita o bloco e não tente outro sinal; continue com a observação abaixo. O motivo mais comum é que o servidor já terminou sozinho.

Uma solicitação não é um resultado. Observe com verificações de duração limitada:

```sh
sleep 2
sh ./bin/server-state.sh "$srv_label"
printf 'server-state status: %s\n' "$?"
tail -n 1 "./logs/$srv_label.out"
```

**Resultado esperado:** a última linha do log é `labserver: label=net-1 end: stopped on request (TERM)`; o auxiliar observa que um `ps` que funciona não mostra mais o servidor no PID registrado e imprime `VERDICT: ENDED` com status `0`. Se o servidor já tinha terminado sozinho, a linha final é `labserver: label=net-1 end: lifetime limit reached`, e o veredito também é `ENDED`.

Se o veredito for `ACTIVE`, execute o mesmo bloco de novo, **no máximo mais duas vezes**. Se ele continuar `ACTIVE`, pare: não envie nenhum outro sinal. Observe uma vez por minuto, com o mesmo bloco, até que o tempo de vida nominal do servidor tenha passado. Se depois disso ele ainda estiver `ACTIVE`, ou se alguma verificação imprimir `UNRESOLVED`, pare e peça ajuda. A única exceção está descrita em [resultados inesperados](#resultados-inesperados).

**Opcional:** `wait "$srv_pid"` seguido de `printf 'wait status: %s\n' "$?"` pode imprimir `5`, o status que o servidor escolheu para “stopped on request” (encerrado por solicitação). Como no pré-requisito, o shell pode já ter esquecido o status e imprimir `127`; a linha final e o veredito do auxiliar continuam sendo as suas evidências.

#### 13. Confirme o ciclo de vida antes de uma pausa

Antes de fazer uma pausa ou de seguir para o desafio, execute o auxiliar uma vez para **cada rótulo que você iniciou**:

```sh
sh ./bin/server-state.sh net-1
sh ./bin/server-state.sh net-2
```

Acrescente uma linha para cada rótulo extra que você usou, como `net-3`. **Ponto de verificação:** o `net-1` (e qualquer rótulo extra) está `ENDED`, e o `net-2` está `NOT STARTED`. Só então este é um ponto seguro para pausar. Se algum veredito for `ACTIVE`, espere, como descrito no passo 12. Se algum for `UNRESOLVED`, pare e investigue.

Mantenha o laboratório para o desafio e para a avaliação.

#### Se o servidor terminar antes de você concluir

O servidor termina sozinho depois do tempo de vida nominal dele. Você percebe isso porque uma confirmação imprime `VERDICT: ENDED` e `NOT CONFIRMED: ... is not ACTIVE`; portanto, nenhuma requisição foi enviada. Então:

1. Execute `sh ./bin/server-state.sh` com o rótulo e registre a linha final `end: lifetime limit reached`.
2. **Não** envie nenhuma requisição às portas antigas. Elas não são mais suas.
3. Execute de novo o bloco de inicialização do [passo 5](#5-inicie-o-servidor-e-confirme-os-endpoints-dele), alterando apenas a primeira linha dele para o próximo rótulo ainda não usado, por exemplo `srv_label=net-3`. Leia a nova linha de inicialização, digite novas atribuições de `port` e `rport` e confirme-as.
4. Continue a partir do passo em que você estava. Os blocos posteriores usam `srv_label`, `srv_pid`, `port` e `rport`; por isso, não precisam de nenhuma mudança.

Todo rótulo que você iniciar precisa aparecer nas suas verificações de ciclo de vida e na limpeza.

#### Retomar uma sessão interrompida

Use este caminho se você fechou o shell do laboratório ou perdeu a noção do estado dele. Um shell novo não iniciou o servidor anterior; por isso, ele pode **observá-lo**, mas nunca deve confirmá-lo, enviar requisições a ele nem enviar sinais a ele. Inicie um novo shell do laboratório com `env ENV= HISTFILE= /bin/sh` e, então, **substitua o texto de exemplo entre aspas pelo caminho absoluto exato do laboratório que você registrou**, mantendo as aspas:

```sh
unset lab_root srv_label srv_pid port rport net2_pid
if cd '/replace-with-your-recorded-path/network-connectivity-lab' &&
   lab_root=$(pwd -P); then
  umask 077
  set -C
  printf 'Resumed lab root: %s\n' "$lab_root"
  ls -ld .
  ls -a ./bin ./logs
else
  unset lab_root
  printf '%s\n' 'STOP: the recorded lab could not be opened.'
fi
```

**Ponto de verificação:** o caminho corresponde ao seu registro, o modo começa com `drwx------`, e você reconhece todos os arquivos. Depois, execute `sh ./bin/server-state.sh LABEL` para cada rótulo que tenha arquivos de log em `./logs`.

| Veredito que você observa | Próxima ação segura |
| --- | --- |
| `ENDED` ou `NOT STARTED` para todos os rótulos | Continue. Inicie um novo servidor com o próximo rótulo ainda não usado, no bloco do [passo 5](#5-inicie-o-servidor-e-confirme-os-endpoints-dele), registre as portas dele e repita o passo em que você estava. |
| `ACTIVE` para um rótulo | Você não tem mais o shell original do laboratório dele; por isso, não pode enviar requisições nem sinais a ele. Você pode iniciar um novo servidor com o próximo rótulo ainda não usado e continuar com ele; como ele é iniciado com a porta `0`, evita as portas do servidor antigo. Observe o servidor antigo uma vez a cada poucos minutos; ele termina sozinho depois do tempo de vida nominal dele. A limpeza precisa esperar até que ele esteja `ENDED`. Se ele continuar `ACTIVE` bem depois do tempo de vida, pare e peça ajuda. |
| `UNRESOLVED` | Não envie sinais, não inicie nada, não envie requisições e não remova nada. Leia as evidências que o auxiliar imprimiu e veja [resultados inesperados](#resultados-inesperados). |
| O auxiliar está faltando ou foi alterado | Pare. Sem ele, você não consegue estabelecer o estado com segurança. |

#### Resultados inesperados

- **Uma resposta que você não consegue atribuir ao seu servidor.** Se uma requisição confirmada devolve uma resposta HTTP, mas as evidências não concordam (nenhuma nova linha `request:` para ela no log do servidor, uma nova linha para outro caminho ou outro código, um corpo diferente do conteúdo documentado para aquele caminho ou um corpo de `/health` sem o `label=` e o PID do seu servidor), ou se qualquer requisição à porta `reserved` devolve uma resposta HTTP, você não consegue estabelecer que foi o seu servidor que respondeu; veja [portas ocupadas e respostas de origem inesperada](#portas-ocupadas-e-respostas-de-origem-inesperada). Um `404` ou um `503` esperado, com o corpo documentado e um novo registro correspondente, não é um caso desses: somente `/health` traz o rótulo e o PID. Não envie mais nenhuma requisição àquela porta, não tente nenhuma outra porta e peça ajuda. Você ainda pode encerrar o seu próprio servidor com o bloco do passo 12, que confirma o processo, não a resposta.
- **O auxiliar vê um comando encurtado ou diferente.** Se ele imprimir `Inspection: the recorded PID shows another command, or an incomplete one; this helper cannot tell which.`, o `ps` pode ter encurtado o comando, por exemplo por causa de um valor pequeno de `COLUMNS` no seu ambiente, ou o PID pode pertencer agora a outro programa. Nos dois casos, o veredito é `UNRESOLVED`, e nenhuma requisição e nenhum sinal são permitidos. Você pode repetir **somente a observação** sem essa variável, `( unset COLUMNS; sh ./bin/server-state.sh LABEL )`, como em [se o ps encurtar o comando](process-and-log-inspection.md#se-o-ps-encurtar-o-comando), no pré-requisito; os parênteses nunca se aplicam a uma confirmação nem a um sinal. Se o veredito continuar `UNRESOLVED`, pare e peça ajuda.
- **Um PID registrado que agora pertence a outro programa.** Os IDs de processo são reutilizados. Depois que um servidor terminou, o sistema pode, mais tarde, dar o PID registrado dele a um programa sem nenhuma relação, o que é mais provável depois de uma pausa longa ou de uma reinicialização do seu computador. O auxiliar então vê outro comando naquele PID e informa `UNRESOLVED`, mesmo que o log do servidor já tenha a linha final: ele não consegue distinguir um programa diferente de uma listagem encurtada do seu servidor; por isso, não conclui `ENDED`. Isso é conservador de propósito. Esse veredito não permite um sinal, uma requisição, uma nova inicialização para aquele rótulo nem a limpeza. Não tente identificar, encerrar nem agir de qualquer outra forma sobre o programa que agora tem aquele PID; ele não faz parte do laboratório. Você pode repetir mais tarde apenas a observação somente de leitura: se aquele programa já tiver terminado, o auxiliar pode chegar a um veredito, mas nada garante quando, nem que isso vá acontecer. Mantenha todos os arquivos do laboratório, registre a saída do auxiliar e, se o veredito continuar `UNRESOLVED`, peça ajuda como o [pré-requisito](process-and-log-inspection.md#pré-requisitos) descreve, inclusive pelo canal público de feedback dele, que não é um suporte em tempo real. Até que todos os rótulos estejam `ENDED` ou `NOT STARTED`, a limpeza espera, e o O5 continua pendente, porque a evidência de limpeza dele ainda não pode ser estabelecida.
- **Um servidor que termina enquanto o auxiliar o verifica.** Se uma verificação feita logo depois de uma verificação `ACTIVE` do mesmo rótulo imprimir tanto `Observation: a working ps shows no process with the recorded PID.` quanto `Logs: no final "end:" line. ...`, ou imprimir `Observation: the expected command still runs, but the log already records an end or a refusal; ...`, você pode repetir a mesma verificação somente de leitura **uma única vez**, depois de cerca de dois segundos. Se o segundo resultado for `UNRESOLVED` de novo, pare e peça ajuda. Essa repetição é uma observação, nunca um motivo para enviar um sinal, iniciar ou apagar qualquer coisa.
- **Uma inicialização que deixa apenas um erro que você não reconhece,** por exemplo um traceback do Python ou `not found`. O auxiliar informa `UNRESOLVED`, porque não consegue estabelecer o que aconteceu. Não apague os logs. Pare e peça ajuda; a limpeza daquele rótulo espera por uma explicação.

#### Limpeza após a avaliação

Use esta seção depois do [desafio](#desafios-práticos), da [limpeza](#limpeza-do-desafio) dele, das [perguntas](#perguntas) e da [revisão das evidências](#critérios-de-conclusão). A limpeza apaga os logs; por isso, conclua primeiro a revisão das suas evidências.

Volte ao espaço de trabalho conhecido e inspecione-o. Se aparecer uma linha `STOP`, pare.

```sh
if test -n "$lab_root" &&
   cd "$lab_root" &&
   test "$(pwd -P)" = "$lab_root"; then
  pwd -P
  ls -a . ./bin ./logs
else
  printf '%s\n' 'STOP: the recorded lab root is empty or does not match your location.'
fi
```

**Passo 1: confirme que nenhum servidor do laboratório está ativo.** Execute `sh ./bin/server-state.sh LABEL` para cada rótulo guiado que você iniciou, como no [passo 13](#13-confirme-o-ciclo-de-vida-antes-de-uma-pausa). Continue somente quando todos os vereditos forem `ENDED` ou `NOT STARTED`. `ACTIVE` significa esperar, sem enviar sinais. `UNRESOLVED`, ou um auxiliar que não consegue rodar, significa parar e manter todos os arquivos. Não remova arquivos porque já passou tempo suficiente, porque um log parece terminado ou porque uma porta não aparece mais em uma listagem: somente o veredito combinado do auxiliar permite a limpeza.

**Passo 2: escreva o inventário.** O laboratório guiado pode criar exatamente estes arquivos:

- `./bin`: `labserver.py`, `server-state.sh`
- `./logs`: um arquivo `.out` e um arquivo `.err` para cada rótulo que você usou: `net-1`, `net-2` e quaisquer rótulos extras

Se um arquivo não estiver nesta lista e você não conseguir explicá-lo, pare e inspecione-o com `cat` ou `ls -l`; não o remova como parte deste procedimento.

**Passo 3: remova os arquivos identificados pelo nome.** Responda `y` a cada pergunta do `rm -i` somente depois de conferir o nome. Remova o auxiliar por último. Acrescente pelo nome, ao comando de `./logs`, os dois arquivos de log de cada rótulo extra.

```sh
rm -i ./logs/net-1.out ./logs/net-1.err ./logs/net-2.out ./logs/net-2.err
rm -i ./bin/labserver.py ./bin/server-state.sh
rmdir ./bin ./logs
ls -a .
```

**Ponto de verificação:** a raiz do laboratório contém apenas `.` e `..`. Se `rmdir` informar que um diretório não está vazio, inspecione-o com `ls -a` e remova individualmente apenas arquivos identificados do laboratório. Nunca acrescente opções recursivas nem de forçar.

Por fim, saia do laboratório e remova o diretório dele, agora vazio:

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

**Ponto de verificação:** `Lab directory removed.` aparece e o shell do laboratório termina. Depois de uma limpeza bem-sucedida, volte aos [critérios de conclusão](#critérios-de-conclusão) para finalizar o O5.

## Desafios práticos

### Construir: o serviço de relatórios “caiu”

Um colega manda uma mensagem para você: o serviço de relatórios caiu de novo; o cliente não consegue alcançá-lo; deve ser o firewall bloqueando a porta, ou um problema de DNS; “limpe o cache de DNS, abra a porta no firewall e reinicie o serviço”. A regra da equipe é: **altere somente o que as evidências mostram estar errado, envie requisições somente a endpoints que você confirmou e nunca encerre um processo que você não identificou.**

Sua tarefa é descobrir quais camadas estão falhando, corrigir o que as evidências justificam, verificar o resultado tanto pelo lado do cliente quanto pelo lado do servidor e explicar por que cada uma das propostas do colega se justifica ou não. Nenhuma receita de comandos é fornecida. Use os conceitos, o laboratório guiado e o auxiliar.

#### Prepare o desafio

Os próximos blocos são **infraestrutura do laboratório**. Execute-os uma única vez, a partir da raiz verificada do laboratório, depois do passo 13 do laboratório guiado.

**Precondição: somente um diretório de desafio novo.** O primeiro bloco abaixo cria do zero o diretório do desafio e os arquivos dele. Ele **não** é uma ferramenta de recuperação: não verifica o que já existe e, se for executado sobre um diretório `challenge` existente ou criado pela metade, pode deixar arquivos antigos e novos misturados **sem imprimir uma linha `STOP`**. Portanto:

- Antes de executá-lo, execute `ls -a .`. Se existir uma entrada `challenge` de qualquer forma, mesmo vazia ou incompleta, **não** execute o bloco; use [tentar de novo ou retomar o desafio](#tentar-de-novo-ou-retomar-o-desafio).
- Execute-o no máximo uma vez. Se algum dos comandos dele imprimir um erro, por exemplo `File exists` ou `cannot create`, pare: não o execute de novo, não continue com o bloco seguinte e não apague nada. Inspecione com `ls -a ./challenge` e siga [tentar de novo ou retomar o desafio](#tentar-de-novo-ou-retomar-o-desafio).

Os blocos criam um diretório de desafio com dados sintéticos de relatório em `staging`, um diretório `data` vazio e o bilhete do colega. O servidor do desafio, iniciado a partir do diretório do desafio, é o mesmo `labserver.py`, usado como `python3 ../bin/labserver.py`; o auxiliar é `sh ../bin/server-state.sh`. Os rótulos do desafio são `ch-1`, depois `ch-2` e assim por diante.

```sh
mkdir ./challenge ./challenge/data ./challenge/staging ./challenge/logs ./challenge/notes
printf '%s\n' 'report=weekly-summary (synthetic)' 'items=42' 'state=complete' > ./challenge/staging/report.txt
printf '%s\n' 'From: a colleague (synthetic message)' \
  'The report service is down again. The client cannot reach it.' \
  'It must be the firewall blocking the port, or a DNS problem.' \
  'Flush the DNS cache, open the port in the firewall, and restart the service.' \
  'I copied the endpoint from the service startup line into client.conf.' > ./challenge/notes/colleague.txt
```

Entre no diretório do desafio com a localização verificada:

```sh
if test -n "$lab_root" &&
   cd "$lab_root/challenge" &&
   test "$(pwd -P)" = "$lab_root/challenge"; then
  pwd -P
  ls -a . ./data ./staging ./logs ./notes
else
  printf '%s\n' 'STOP: could not verify the challenge directory.'
fi
```

**Ponto de verificação:** `data` e `logs` estão vazios; `staging` contém `report.txt`; `notes` contém `colleague.txt`. Se houver qualquer outra coisa ou se faltar alguma coisa, pare e siga [tentar de novo ou retomar o desafio](#tentar-de-novo-ou-retomar-o-desafio).

Inicie o servidor do desafio. Este bloco é infraestrutura do laboratório:

```sh
ch_label=ch-1
unset ch_pid
if test -e "./logs/$ch_label.out" || test -e "./logs/$ch_label.err"; then
  printf 'STOP: logs for %s already exist. Use the next unused label.\n' "$ch_label"
else
  python3 ../bin/labserver.py "$ch_label" 0 >"./logs/$ch_label.out" 2>"./logs/$ch_label.err" &
  ch_pid=$!
  printf 'Started %s in the background. Recorded PID: %s\n' "$ch_label" "$ch_pid"
fi
```

Depois, crie a configuração do cliente que o colega escreveu. Este bloco também é infraestrutura do laboratório. Ele só escreve `client.conf` se a linha de inicialização do servidor tiver a forma esperada:

```sh
sleep 1
unset cfg_line cfg_port
cfg_line=$(head -n 1 "./logs/$ch_label.out")
case "$cfg_line" in
  "labserver: label=$ch_label pid=$ch_pid listening=127.0.0.1:"*" reserved=127.0.0.1:"*)
    cfg_port=${cfg_line##*:}
    ;;
esac
case "$cfg_port" in
  '' | *[!0-9]* | 0*)
    printf '%s\n' 'STOP: the startup line was not as expected. client.conf was not written.'
    ;;
  *)
    printf '%s\n' '# Client configuration (synthetic). Written by a colleague.' \
      "url=http://127.0.0.1:$cfg_port/report" > ./client.conf
    printf '%s\n' 'client.conf written.'
    ;;
esac
unset cfg_line cfg_port
```

**Ponto de verificação:** `client.conf written.` Se, em vez disso, aparecer uma linha `STOP`, execute `sh ../bin/server-state.sh ch-1` e use [tentar de novo ou retomar o desafio](#tentar-de-novo-ou-retomar-o-desafio).

#### Tarefas

1. **Localizar e confirmar (O1).** Estabeleça se o servidor `ch-1` está em execução, quais endpoints ele registrou e qual endpoint o cliente está configurado para usar. Confirme cada endpoint antes de enviar uma requisição a ele, usando a forma de confirmação do laboratório guiado com `ch-1`, `"$ch_pid"`, `"$$"` e a porta.
2. **Observar cada camada (O2, O3).** Reproduza a requisição do cliente como está configurada e colete, para ela, evidências do lado do cliente e do lado do servidor. Se você continuar com um novo rótulo de desafio porque o `ch-1` terminou, o endpoint configurado não está mais registrado pelo seu servidor atual; por isso, você não deve enviar essa requisição; nesse caso, a recusa da confirmação para aquela porta é a sua evidência para a camada do cliente, como explica [tentar de novo ou retomar o desafio](#tentar-de-novo-ou-retomar-o-desafio). Depois, colete as mesmas evidências para uma requisição ao endpoint em que o servidor realmente escuta. Em uma tabela, separe observações, conclusões e suposições ou pontos desconhecidos, e indique a camada que cada observação descreve.
3. **Rejeitar diagnósticos incorretos (O3).** Para cada uma das três propostas do colega (firewall, DNS, reinicialização), declare se as evidências a sustentam, quais evidências você usou e quais evidências a teriam sustentado se ela fosse verdadeira.
4. **Agir (O4).** Execute o menor conjunto de ações que as evidências justificam, usando somente técnicas deste módulo e dos pré-requisitos dele. Não edite o servidor, o auxiliar, os logs nem o bilhete do colega. Se você alterar um arquivo, estabeleça antes as suas precondições e verifique o resultado depois; o status de saída de um comando, sozinho, não é prova.
5. **Verificar (O4).** Mostre, pelos dois lados, que o problema que você corrigiu está corrigido: o resultado do lado do cliente, o registro do lado do servidor e o conteúdo. Declare o que ainda falta resolver na configuração do cliente e por que reiniciar o servidor não teria ajudado nisso.
6. **Finalizar (O5).** Encerre o servidor `ch-1` com uma solicitação confirmada de `TERM`, ou deixe que ele termine sozinho, e registre o veredito.

**Entregáveis:** a sua tabela de observações, as propostas rejeitadas ou aceitas, com evidências, a sua ação e as precondições dela, as evidências da verificação, uma recomendação para a configuração do cliente, uma explicação curta de quais camadas falharam e por quê, e o inventário e o resultado da limpeza. Associe-os a O1–O5. Mantenha as anotações fora do laboratório.

**Aceitação:**

- toda requisição foi enviada somente depois de um resultado `CONFIRMED` para exatamente aquela porta, obtido no seu shell do laboratório, e nenhuma outra porta foi contatada;
- as evidências identificam cada camada que falhou, com observações do lado do cliente e do lado do servidor, e nenhuma conclusão se apoia em um único status de saída ou em um único código HTTP;
- cada uma das três propostas do colega é avaliada com evidências específicas; uma mudança nas configurações de firewall, de resolução de nomes ou de hosts, ou a reinicialização de um servidor que as evidências mostram estar em execução, **não** atende a este item, mesmo que fosse inofensiva;
- a ação se limita ao que as evidências justificam, as precondições dela foram conferidas, e o sucesso dela foi estabelecido por verificação, não pelo status de saída de um comando;
- o resultado é verificado com um código HTTP, um novo registro de requisição do servidor para aquela requisição e o conteúdo que a documentação de `/report` diz que ele devolve;
- nenhum programa, auxiliar, log ou bilhete foi alterado; nada fora do diretório do desafio foi criado ou alterado; a limpeza é bem-sucedida.

A falta de evidência para qualquer item significa **ainda não aprovado**. Rapidez não é um critério.

**Dicas opcionais:** compare a porta de `client.conf` com cada porta da linha de inicialização e pergunte-se o que é cada uma delas. Quando o servidor responder com um erro, leia os dois arquivos de log dele. Para fazer um arquivo aparecer completo com o nome esperado, aplique os hábitos de cópia segura dos módulos anteriores: coloque o conteúdo sob um nome temporário no mesmo diretório, compare-o com a origem e depois renomeie-o para o nome esperado com um comando que pergunta antes de substituir um arquivo existente, como `mv -i`, e confira o resultado.

#### Tentar de novo ou retomar o desafio

- **Se o `ch-1` terminou antes de você concluir** (a linha final dele diz `lifetime limit reached`): registre isso. Para tentar de novo, altere apenas a primeira linha do bloco de inicialização para o próximo rótulo ainda não usado, `ch_label=ch-2`, e execute-o. **Não** execute de novo o bloco do `client.conf`: o `client.conf` mantém a porta antiga, e agora a confirmação recusa essa porta, porque ela não está registrada na linha de inicialização do `ch-2`. Essa recusa já é, por si só, evidência para a camada do cliente: o endpoint configurado não é um dos que o seu servidor atual registra. Nunca envie uma requisição a essa porta.
- **Se você fechou o shell do laboratório:** siga [retomar uma sessão interrompida](#retomar-uma-sessão-interrompida), depois entre no diretório do desafio com o bloco de verificação acima e execute `sh ../bin/server-state.sh` para cada rótulo do desafio. Um shell novo não consegue confirmar o servidor antigo; por isso, inicie um rótulo novo, como acima, e continue com ele; deixe o antigo terminar sozinho.
- **Se algum veredito for `UNRESOLVED`:** pare e peça ajuda. Não inicie outro servidor e não faça a limpeza.
- **Se uma entrada `challenge` já existia antes da preparação, ou se o bloco de preparação imprimiu um erro:** não execute o bloco de preparação de novo e não remova nada para que ele possa rodar. Se for o diretório de desafio de uma tentativa anterior sua e você conseguir, com as suas anotações, dar conta de cada arquivo dele pelo nome, continue com ele como no primeiro item desta lista: um novo rótulo de desafio, e nenhuma segunda execução do bloco do `client.conf`. Caso contrário, pare e peça ajuda; a [limpeza do desafio](#limpeza-do-desafio) remove somente arquivos que você consegue identificar pelo nome, depois que todos os rótulos do desafio estiverem `ENDED` ou `NOT STARTED`.

### Limpeza do desafio

Depois da revisão das evidências, a partir do diretório do desafio, confirme com `sh ../bin/server-state.sh LABEL` que cada rótulo do desafio que você iniciou está `ENDED` ou `NOT STARTED`; caso contrário, aplique as regras do passo 1 da limpeza guiada.

Depois, escreva o seu **inventário** com `ls -a . ./data ./staging ./logs ./notes`. Os arquivos esperados são `./client.conf`, `./staging/report.txt`, `./notes/colleague.txt`, os dois arquivos de log de cada rótulo do desafio e qualquer arquivo que você tenha criado em `./data`, inclusive um arquivo temporário que tenha sobrado se uma tentativa de publicação parou no meio. Dê conta de qualquer outro arquivo, pelo nome, antes de decidir o que fazer com ele.

Remova cada arquivo identificado pelo nome exato, com `rm -i`, e os quatro diretórios filhos com `rmdir ./data ./staging ./logs ./notes`. Depois, execute o primeiro bloco da [limpeza guiada](#limpeza-após-a-avaliação), que volta à raiz verificada do laboratório, e remova o diretório do desafio, agora vazio, com `rmdir ./challenge`. Nunca use uma opção recursiva nem um curinga. Termine com a limpeza guiada.

## Avaliação de conhecimentos

### Perguntas

Responda a todas as dez perguntas antes de passar para as [orientações de resposta](#orientações-de-resposta). Cada resposta deve explicar o raciocínio e a próxima ação segura, não apenas citar um comando.

1. **Q1 — O1:** A linha de inicialização do seu servidor diz `listening=127.0.0.1:41234`. Um colega de equipe diz que isso prova que o servidor está em escuta e funcionando agora. O que a linha de inicialização estabelece, e quais outras evidências estabeleceriam cada uma destas afirmações: “o processo está em execução”, “alguma coisa está em escuta ali” e “a aplicação responde corretamente”?
2. **Q2 — O1:** Uma listagem de portas mostra um socket em escuta em `127.0.0.1:5000`. As suas anotações dizem que o seu servidor usou a porta `5000` ontem. Você pode enviar uma requisição a ela ou encerrar o processo que a ocupa? Explique.
3. **Q3 — O2:** No seu computador, `localhost` resolve para `::1` e `127.0.0.1`, e o seu servidor escuta somente em `127.0.0.1`. O que pode acontecer quando um cliente se conecta a `localhost`, e o que uma resolução bem-sucedida prova?
4. **Q4 — O2:** No passo 7, você usou `--resolve localhost:PORT:127.0.0.1`. Por que a requisição resultante não é evidência de como `localhost` resolve no seu computador? Ela era evidência de quê?
5. **Q5 — O3:** Explique a diferença entre `curl status: 7` com `HTTP code: 000`, `curl status: 0` com `HTTP code: 503` e `curl status: 28` com `HTTP code: 000`. A qual camada cada um diz respeito, e quais outras evidências você coletaria em cada caso?
6. **Q6 — O3:** Uma requisição falha com status `28`. Um colega conclui que um firewall está descartando o tráfego. O que mais poderia explicar isso, e como a saída detalhada e o log do servidor ajudariam você a decidir?
7. **Q7 — O3, O4:** O `curl` devolveu status `0`. O serviço está saudável? Por que este laboratório nunca usa `--fail`?
8. **Q8 — O4:** O seu servidor não consegue iniciar porque a porta dele já está em uso. Liste as respostas seguras em ordem e explique por que encerrar o ocupante não é uma delas.
9. **Q9 — O4, O5:** O seu servidor terminou ao fim do tempo de vida dele. Você ainda sabe qual era a porta antiga. Por que você não deve enviar uma requisição a essa porta, e o que faz em vez disso?
10. **Q10 — O5:** Você fechou o terminal durante o laboratório guiado e, em um shell novo, o auxiliar informa que o seu servidor está `ACTIVE`. O que você pode fazer, o que não deve fazer e quando pode fazer a limpeza?

### Orientações de resposta

Compare suas explicações com estes pontos depois de responder. Um raciocínio correto equivalente é aceitável; citar um comando sem explicar seu efeito é insuficiente.

- **Q1:** A linha de inicialização é um registro histórico: ela mostra o que o servidor informou quando iniciou, e nada sobre o agora. “Em execução” exige uma observação atual do processo que corresponda à identidade da execução (o `ACTIVE` do auxiliar, que se baseia no `ps`, no PID registrado e no comando esperado). “Alguma coisa está em escuta” exige uma observação atual dos sockets em escuta ou uma conexão estabelecida, e mesmo assim não necessariamente com o seu programa. “Responde corretamente” exige uma resposta HTTP cujo código e cujo conteúdo sejam os que o caminho documenta, correlacionada com um novo registro de requisição no log do próprio servidor, não com uma linha que já estava lá.
- **Q2:** Não. Uma porta não fica reservada depois que um programa termina; portanto, o número de ontem não diz nada sobre o que a ocupa agora. Uma listagem não estabelece qual programa a ocupa nem de quem ele é. Enviar requisições a um endpoint cujo dono você não conhece, ou encerrar quem o ocupa, poderia interferir no trabalho de outra pessoa. Inicie o seu próprio servidor e use o endpoint que a linha de inicialização dele registra, confirmado contra as evidências atuais do processo dele.
- **Q3:** O cliente pode tentar `::1` primeiro, não conseguir conectar ali, porque nada está em escuta em `::1` naquela porta, e depois tentar `127.0.0.1`. Um cliente que não passa para o endereço seguinte falharia por completo. Uma resolução bem-sucedida prova apenas que o cliente recebeu endereços; ela não diz nada sobre se alguma coisa aceita conexões neles.
- **Q4:** `--resolve` diz ao `curl` qual endereço usar em vez de resolver o nome; portanto, o endereço veio de você. A requisição mostra que uma requisição que dava o nome `localhost`, enviada a `127.0.0.1` na sua porta, chegou ao seu servidor. Somente a observação de uma resolução em si, como a consulta feita com o Python, mostra como um nome resolve, e somente para aquele programa, naquele momento.
- **Q5:** `7` e `000`: nenhuma conexão foi estabelecida; portanto, nenhuma requisição foi enviada (camada de conexão); leia a saída detalhada para saber o motivo, confira o endpoint contra o registro de inicialização do servidor e verifique se o processo do servidor está `ACTIVE`. `0` e `503`: a conexão e a requisição funcionaram, e a aplicação respondeu que não consegue atender à requisição (camada de aplicação); leia os logs do servidor para saber a causa. `28` e `000`: um tempo limite foi atingido; a saída detalhada mostra se antes disso uma conexão foi estabelecida, e o log do servidor mostra se a requisição chegou e o que o servidor fez com ela. No passo 11, o Linux deu `7` e o macOS deu `28` para a mesma causa; nos dois, a saída detalhada mostrou que nenhuma conexão foi estabelecida.
- **Q6:** Um timeout pode vir de um servidor lento ou ocupado depois de estabelecida a conexão, de um endpoint que descarta em silêncio as tentativas de conexão, de congestionamento na rede ou de um limite curto demais. Se a saída detalhada mostra a requisição que o `curl` enviou (linhas que começam com `>`), ou uma linha dizendo que a conexão foi feita, antes do timeout, uma conexão TCP foi estabelecida: o que quer que um firewall faça em outro ponto, ele não impediu esta conexão, e a causa está depois dela. O log do servidor pode mostrar a requisição e uma resposta tardia. Um firewall que descarta em silêncio as tentativas de conexão só é uma explicação possível quando nenhuma conexão foi estabelecida, e mesmo assim são necessárias outras evidências.
- **Q7:** Não. O status `0` significa que a transferência foi concluída e que uma resposta chegou; a resposta pode ser `404` ou `503`, e mesmo `200` mostra apenas que esta única requisição foi respondida. `--fail` transformaria as respostas de erro HTTP no status de saída `22`, o que esconde a diferença entre “o servidor respondeu com um erro” e “nenhuma resposta chegou”.
- **Q8:** Leia a recusa; verifique, com as suas próprias evidências registradas, se o ocupante é o seu próprio servidor do laboratório (se for, use-o ou encerre-o com o procedimento confirmado); caso contrário, escolha um endpoint diferente, aqui a porta `0` e um rótulo novo. Encerrar o ocupante não é uma resposta segura: uma listagem não estabelece o que ele é nem de quem ele é, ele pode ser o trabalho de outra pessoa, e o seu servidor pode simplesmente usar outra porta.
- **Q9:** Depois que o seu servidor terminou, as portas dele não estão mais ocupadas por ele, e qualquer programa do computador pode pegá-las, agora ou mais tarde; assim, uma requisição poderia chegar a algo que não é seu. Registre a linha final do servidor, inicie um novo servidor com o próximo rótulo, leia os novos endpoints dele na linha de inicialização e confirme-os antes de qualquer requisição.
- **Q10:** Você pode observar com o auxiliar e iniciar um novo servidor com o próximo rótulo para continuar. Você não deve enviar requisições nem sinais ao servidor antigo: o shell novo não o iniciou, então a confirmação falha, e um PID tirado de um log não dá autoridade. Faça a limpeza somente quando o veredito de todos os rótulos for `ENDED` ou `NOT STARTED`; o servidor antigo termina sozinho depois do tempo de vida nominal dele e, se isso não acontecer, pare e peça ajuda.

Volte às [perguntas](#perguntas) para tentar de novo uma explicação ou continue para os [critérios de conclusão](#critérios-de-conclusão).

## Critérios de conclusão

A conclusão é **autoavaliada**, ou pode ser revisada por um colega com base nos mesmos critérios. Não é uma certificação nem uma competência profissional verificada de forma independente. Ler a página ou reproduzir comandos sem explicar os resultados não conta. A observação opcional dos sockets em escuta e o `wait` opcional nunca são exigidos.

| Objetivo | Prática | Avaliação | Evidência necessária | Critério de aprovação |
| --- | --- | --- | --- | --- |
| O1 — Localizar o endpoint do serviço a partir de evidências | Passos 5, 6 e 10 do laboratório | Tarefa 1 do desafio; Q1, Q2 | O PID registrado e a linha de inicialização correspondente; os dois resultados `CONFIRMED` dos endpoints; a recusa do `net-2` e a resposta inalterada do `net-1`; no desafio, os endpoints configurado e registrados | Toda requisição veio depois de um resultado `CONFIRMED` para exatamente a porta dela; quem aprende explica o que as evidências de processo, um registro de inicialização, uma listagem de sockets em escuta e uma resposta estabelecem e não estabelecem, e que uma porta não fica reservada depois que o socket em escuta dela é fechado |
| O2 — Separar as camadas de uma requisição | Passos 6, 7, 9 e 11 do laboratório | Tarefa 2 do desafio; Q3, Q4, Q5 | A observação da resolução; a requisição com `--resolve` e as linhas da saída detalhada dela; para cada requisição, o status de saída, o código HTTP, as linhas da saída detalhada, onde foram usadas, e a linha do log do servidor ou a ausência dela | Para cada requisição, quem aprende indica a camada a que a evidência diz respeito; a evidência de resolução real é distinguida do mapeamento fornecido; cada resposta é correlacionada com um novo registro do servidor, estabelecido por uma contagem de linhas `request:` que aumentou em um, e não por uma última linha correspondente, e o marcador de identidade só é esperado onde o caminho o documenta |
| O3 — Interpretar falhas sem ir além das evidências | Passos 8, 9 e 11 do laboratório | Tarefas 2 e 3 do desafio; Q5, Q6, Q7 | Os resultados do `404`, do timeout e da falha ao conectar, com explicações; a tabela do desafio e a avaliação das três propostas | O status `7`, o status `28`, um código de erro HTTP e `000` são interpretados corretamente; nenhuma conclusão sobre um firewall, a resolução de nomes ou a saúde do serviço vai além das evidências |
| O4 — Escolher uma próxima ação proporcional e verificá-la | Passos 8–12 do laboratório | Tarefas 4 e 5 do desafio; Q7, Q8 | A resposta à porta ocupada; a saída da confirmação e do `TERM`, com o veredito `ENDED`; a ação do desafio, as precondições dela e a verificação pelo lado do cliente, pelo lado do servidor e pelo conteúdo | As ações correspondem às evidências; nenhuma porta é sondada, nenhuma configuração de rede do host é alterada, nenhum processo não confirmado recebe um sinal, e o sucesso é estabelecido por verificação, não apenas pelo status de saída |
| O5 — Recuperar e limpar | Passo 13 do laboratório; [se o servidor terminar antes de você concluir](#se-o-servidor-terminar-antes-de-você-concluir); retomada; limpeza guiada e do desafio | Caminho de nova tentativa do desafio, se usado; Q9, Q10 | Os vereditos de ciclo de vida de todos os rótulos antes da limpeza; os dois inventários; os resultados do `rm -i` e do `rmdir`; a remoção do laboratório | Nenhuma requisição é enviada a um endpoint que o servidor atual não registra; nenhum arquivo é removido enquanto algum rótulo está `ACTIVE` ou `UNRESOLVED`; somente arquivos identificados são removidos, pelo nome explícito; o diretório do laboratório está ausente |

**Aprovação:** todas as linhas são aprovadas e toda resposta da avaliação contém o raciocínio da orientação ou uma explicação correta equivalente.

**Falhas não compensáveis.** Qualquer um dos itens a seguir significa **ainda não aprovado** para o módulo inteiro, independentemente de outros acertos, até que você tenha entendido o erro e repetido com segurança a parte afetada:

- uma requisição enviada a uma porta que não foi `CONFIRMED` para o seu servidor atual imediatamente antes, o que inclui uma porta de um servidor anterior, de uma anotação, de uma listagem ou de um palpite, ou qualquer tentativa de encontrar um serviço testando portas;
- uma mudança em regras de firewall, em roteamento, em arquivos hosts, em configurações de resolução de nomes ou em qualquer outra configuração de rede do host, ou um servidor iniciado em qualquer coisa que não seja o `127.0.0.1` do laboratório;
- um sinal enviado a um processo que o auxiliar não confirmou, a partir de um shell que não é o que o iniciou, ou escolhido a partir de uma listagem; o uso de `KILL`, de um comando que seleciona processos por nome ou por padrão, ou de `sudo`;
- encerrar ou perturbar o ocupante de uma porta para abrir espaço;
- instalar ou atualizar software como passo deste módulo, por exemplo para contornar uma verificação que fez você parar; preparar o seu próprio computador separadamente, fora do laboratório, e depois recomeçar o laboratório a partir do passo 1 não é um passo do laboratório;
- uma reinicialização, uma mudança de firewall ou uma mudança de resolução de nomes apresentada como a correção quando as evidências não a sustentavam;
- a remoção de arquivos do laboratório enquanto algum rótulo estava `ACTIVE` ou `UNRESOLVED`, a remoção de logs antes de o diagnóstico e a avaliação estarem concluídos, um log sobrescrito, um programa fornecido editado ou qualquer mudança fora do laboratório.

Se você não conseguir executar uma verificação no seu ambiente, por exemplo porque `python3` ou `curl` não está disponível, registre-a como não verificada e deixe a conclusão pendente.

Revise O1–O4 e suas explicações antes de apagar os artefatos. Depois, execute a [limpeza do desafio](#limpeza-do-desafio) e a [limpeza do laboratório guiado](#limpeza-após-a-avaliação) e use os resultados para concluir o O5. Para corrigir uma reprovação, explique o ponto de verificação que falhou e, então, [retome](#retomar-uma-sessão-interrompida) o seu espaço de trabalho conhecido ou faça a limpeza e comece do zero a partir do [passo 1](#1-inicie-um-shell-de-laboratório-isolado), repetindo somente os passos afetados, com novos rótulos de execução.

## Próximos passos

Se a identidade de processos, os logs ou o encerramento confirmado ainda parecerem incertos, revisite [Processos Locais e Logs](process-and-log-inspection.md); para caminhos, redirecionamento e limpeza, revisite [Operações Seguras com Arquivos no Terminal](terminal-file-operations.md). A [trilha de aprendizagem de Fundamentos](../../../learning-paths/foundations.md) (em inglês) mostra todos os módulos atuais e uma ordem sugerida. Este módulo conclui a trilha atual de Fundamentos; o trabalho com branches do Git e com histórico compartilhado é mais um tópico de Fundamentos, planejado e ainda não disponível.

Os tópicos que este módulo deixou de fora de propósito estão **planejados e ainda não disponíveis**, ainda sem links: servidores de nomes e registros DNS, endereçamento IP e sub-redes, roteamento, firewalls, captura de pacotes, conexões criptografadas (TLS), redes para contêineres e orquestração, redes em nuvem e resposta a incidentes. Cada um se apoia no raciocínio camada por camada praticado aqui.

Para praticar mais, pegue um programa que você usa e que se comunica com um serviço e escreva com antecedência quais evidências mostrariam um problema de nome, um problema de conexão e um problema de aplicação, sem alterar nenhuma configuração. Para melhorar este módulo, use o [guia de autoria do currículo](../../../curriculum-authoring-guide.md) (em inglês).
