# Comece aqui

> **Rascunho de tradução, pendente de revisão humana.** Este texto foi preparado com auxílio de IA como versão em português do Brasil de [Start Here](start-here.md) e ainda não foi revisado nem aprovado por uma pessoa. Se houver diferença, vale a versão em inglês, que é a oficial.

Nunca usou um terminal? Você está no lugar certo. Em poucos minutos, você vai abrir um, executar o seu primeiro comando e ficar pronto para a primeira lição.

English: [Start Here](start-here.md).

## Por que vale o seu tempo

A maioria dos servidores, das ferramentas de automação e dos serviços de nuvem é controlada por comandos digitados. Um comando bem pensado pode resolver um problema em segundos; um comando descuidado pode apagar o trabalho de alguém. Este curso ensina o jeito cuidadoso desde o primeiro dia: **saiba onde você está, preveja o que o comando vai fazer, execute-o e confira o resultado.**

## O que você precisa

- Um computador com Linux ou macOS. Os laboratórios foram executados em Linux. No macOS, só as quatro primeiras lições foram executadas, por um script, em um único Mac. Windows e WSL não são suportados nesta versão beta.
- Uma conta de usuário comum e uma pasta pessoal em que você possa criar arquivos. Você nunca precisa de acesso de administrador.
- Nenhuma conta de nuvem, nenhum software pago e nenhuma senha real. Tudo nos exercícios é fictício.

A primeira lição não precisa de mais nada. Alguns módulos seguintes precisam, por exemplo, de Git ou Python: veja [Ferramentas que cada módulo usa](course-guide.pt-BR.md#ferramentas-que-cada-módulo-usa).

## Abra um terminal

**macOS:** pressione Command + Espaço para abrir o Spotlight, digite `Terminal` e pressione Return. Você também pode abrir o Finder, depois Aplicativos, depois Utilitários e, por fim, Terminal.

**Linux:** os detalhes dependem da sua distribuição. Procure um aplicativo chamado "Terminal" (ou "Console") no menu de aplicativos, ou tente o atalho Ctrl + Alt + T, que funciona em muitos ambientes de desktop.

Uma janela se abre com uma linha de texto, à espera do que você vai digitar. Essa linha é o **prompt**.

## Execute seu primeiro comando

O prompt indica que o terminal está pronto. Muitas vezes, ele termina em `$` ou `%`. Digite `pwd` e pressione Enter. Esse comando pergunta ao computador "onde estou?" e não altera nada. Isto é **apenas uma ilustração**, e os nomes são inventados:

```text
learner@laptop:~$ pwd
/home/learner
```

Aqui, `learner@laptop:~$` é o prompt, `pwd` é o que você digita e `/home/learner` é a **saída**, a resposta do computador. A sua vai mostrar a sua própria pasta.

Se apareceu o endereço da sua pasta, você acaba de executar o seu primeiro comando.

## Como inserir um bloco de código

Nas lições, os comandos aparecem em blocos separados. Quatro regras bastam para começar:

1. **Não digite o símbolo do prompt.** O curso já o omite. Espaços, aspas e letras maiúsculas importam.
2. **Execute um bloco por vez, na ordem.** Nunca cole uma lição inteira.
3. **Mantenha junto um comando que ocupa várias linhas,** como um que começa com `if` e termina com `fi`. Se o prompt mudar para `>`, o shell está esperando o restante. Pressione Ctrl+C para descartar o que digitou e confira o bloco antes de tentar de novo.
4. **Responda às perguntas uma por vez.** Para confirmar, digite `y` (de *yes*, sim) e pressione Enter; para recusar, digite `n` e pressione Enter. Em alguns sistemas configurados em português, `s` também confirma; por isso, use `n` sempre que estiver em dúvida. Execute uma linha por vez quando o bloco fizer perguntas, para que a linha seguinte não seja lida como a sua resposta.

Depois, compare o resultado com o **Ponto de verificação** que vem após o bloco. O guia do curso traz as [regras completas, com exemplos](course-guide.pt-BR.md#como-inserir-um-bloco-de-código).

## O que significa STOP

Errar faz parte do aprendizado, e alguns comandos daqui falham de propósito: a lição avisa antes. Se a falha corresponder a esse aviso, continue como a lição orienta. Qualquer outro resultado diferente do descrito significa **pare**. O mesmo vale para uma linha que começa com `STOP`, impressa por uma verificação de segurança.

Quando parar:

1. Não siga adiante na lição e não repita o que falhou.
2. Não apague, mova nem sobrescreva nada. Mantenha tudo o que você não reconhece.
3. Apenas olhe: `pwd -P`, `ls -a` e `cat` mostram informações sem alterá-las.
4. Continue somente quando você souber explicar o que aconteceu e o resultado corresponder ao ponto de verificação, ou siga as instruções de recuperação da lição.
5. Ainda ficou em dúvida? Deixe tudo como está e [peça ajuda](course-guide.pt-BR.md#como-pedir-ajuda).

Parar é um resultado correto, não um fracasso. Antes do seu primeiro laboratório, leia uma vez as [regras completas para parar](course-guide.pt-BR.md#o-que-significa-stop); elas valem para o curso inteiro.

## Os laboratórios não instalam nada

Nenhum laboratório instala software, altera as configurações do seu computador ou precisa de `sudo`. Se uma ferramenta necessária estiver ausente ou for antiga demais, pare nessa verificação. Instalá-la é uma decisão sua, tomada fora do curso; depois, recomece o laboratório desse módulo desde o primeiro passo. Instalar ou alterar software para passar por uma verificação nunca faz parte de um laboratório e, em Network Connectivity Diagnosis, significa que você ainda não foi aprovado no módulo. Veja a [explicação completa](course-guide.pt-BR.md#os-laboratórios-não-instalam-nada).

## Comece a primeira lição

Deixe por perto uma folha de papel ou um arquivo de texto para as suas anotações, fora da pasta de prática, porque a limpeza apaga essa pasta. Nunca anote senhas ou chaves reais.

**[Começar Operações Seguras com Arquivos no Terminal](locales/pt-BR/modules/terminal-file-operations.md#experimente-primeiro)**

Você vai criar uma pequena pasta de prática, trabalhar com alguns arquivos fictícios, resolver um erro proposital e limpar tudo. Os seus próprios arquivos ficam de fora.

Mais tarde, consulte o [guia do curso](course-guide.pt-BR.md) para ver a ordem dos módulos, o glossário e os detalhes de tudo isso.
