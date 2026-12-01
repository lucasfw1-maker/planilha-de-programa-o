# Publicação na Vercel, separada do sistema de obras

Este projeto é exclusivo da **Concresuper — Cascavel PR**. Não altere o projeto, domínio, variáveis, Google Planilhas ou Redis do sistema de obras. O ZIP daquele sistema foi apenas uma referência de layout e fluxo de acesso.

## 1. Repositório

Use `lucasfw1-maker/planilha-de-programa-o`, com os arquivos desta aplicação. Não substitua o repositório `Sistema-` do consórcio. A branch de produção deve conter `vercel.json`, `api/index.mjs`, `storage.mjs`, `schema.mjs`, `server.mjs`, `public/` e os manifests de dependências.

Envie as atualizações da Concresuper para a branch `concresuper`. O projeto de apresentação acompanha a branch `apresentacao`, e o site comercial acompanha `main`. A Vercel aceita o build de produção de cada aplicação operacional apenas pela sua branch.

## 2. Banco próprio

Crie um banco Turso/libSQL **novo e separado**, dedicado à concreteira, pela conta do provedor ou integração disponível na hospedagem. Não use o banco nem tokens do sistema de obras.

Copie para as configurações seguras do novo projeto na Vercel:

| Variável | Origem / finalidade |
| --- | --- |
| `TURSO_DATABASE_URL` | Endereço HTTPS ou libsql com TLS fornecido pelo novo banco |
| `TURSO_AUTH_TOKEN` | Token de acesso de leitura/escrita ao novo banco; mantenha como segredo |
| `CONCRESUPER_PRODUCTION` | Use `true` no projeto da Concresuper para desativar Laboratório, Chamados Técnico/Comercial e a carga de demonstração |
| `ADMIN_SETUP_TOKEN` | Código inicial aleatório, exclusivo, com pelo menos 32 caracteres, para cadastrar o primeiro Programador |
| `APP_ORIGIN` | Opcional: endereço HTTPS exato do novo site, sem barra no final; por padrão usa o hostname da requisição na Vercel |

Cadastre as variáveis nos ambientes de implantação desejados. Não compartilhe produção com previews que possam receber testes de gravação: use um banco separado para preview/teste. Não envie tokens nem senhas pelo chat e não inclua seus valores no Git.

A aplicação cria seu esquema e as configurações padrão no banco indicado. Crie o banco da Concresuper vazio, sem importar dados, clonar uma base ou restaurar um backup. Assim, contas, clientes, equipamentos, colaboradores e agendamentos começam sem registros. Os relatórios operacionais e suas logos vêm da aplicação. Na Vercel, a aplicação recusa iniciar com banco local ou conexão remota sem TLS, em vez de guardar dados em disco efêmero.

## 3. Projeto operacional na Vercel

Se o ConcretLog operacional já tem um projeto publicado, mantenha o projeto com raiz `.` e seu domínio. Preserve o banco anterior durante a transição. No projeto operacional, defina `TURSO_DATABASE_URL` e `TURSO_AUTH_TOKEN` para o novo banco vazio, `CONCRESUPER_PRODUCTION=true` e um novo `ADMIN_SETUP_TOKEN` no ambiente Production. Faça o redeploy e consulte `/api/session` antes de cadastrar o primeiro Programador. O resultado esperado é `needsSetup: true` com `user: null`.

Para uma instalação sem projeto operacional existente, na mesma conta da Vercel:

1. Escolha **Add New → Project** e importe `lucasfw1-maker/planilha-de-programa-o`.
2. Use um nome próprio, por exemplo `concresuper-programacao`. Não selecione o projeto existente do sistema de obras.
3. Mantenha a raiz como `.` e o Framework Preset como **Other**.
4. Use Node.js **24.x**. O arquivo `vercel.json` configura instalação `npm ci`, build `npm run build`, frontend em `public` e API em `api/index.mjs`.
5. Configure as variáveis da seção anterior e faça o deploy.

O site e a API ficam na mesma origem. A Vercel deve resolver as funções Node e os rewrites do arquivo de configuração. O serviço local `npm start` não precisa ficar rodando para o site publicado funcionar.

## 4. Primeiro acesso e validação

1. Abra o **novo endereço** publicado e confira a marca da Concresuper e a unidade Cascavel.
2. Cadastre sua conta Programador pela tela inicial, usando o código definido em `ADMIN_SETUP_TOKEN`. Informe sua senha diretamente na tela HTTPS.
3. Cadastre uma bomba e um vendedor de teste. Confira a troca obrigatória da senha temporária.
4. Faça uma reserva, tente outra conflitante e confirme que o bloqueio funciona. Verifique também uma entrega convencional.
5. Envie uma solicitação com a conta do vendedor e confira o pop-up e a aprovação na conta da logística.
6. Registre o volume entregue e consulte o relatório, além da exportação da agenda de amanhã.
7. Recarregue a página e repita o login para conferir a persistência. Verifique as funções/logs da nova aplicação em caso de erro, sem expor credenciais.
8. Após criar o Programador, remova o código inicial das variáveis da hospedagem e faça o redeploy. Mantenha as credenciais do banco.

A coroa de contorno aparece somente para o único Programador cadastrado inicialmente. Gerente e controlador possuem os mesmos acessos operacionais; vendedor não pode confirmar reservas ou ver dados dos clientes de outros vendedores.

## Evidências e pendências

### Operação com seis unidades

No projeto operacional, mantenha a base atual como Cascavel. Conecte cinco bancos Turso separados para Toledo, Marechal, Guaíra, Palotina e Matelândia. Configure um par de variáveis para cada cidade no ambiente Production, começando com `TOLEDO_TURSO_DATABASE_URL` e `TOLEDO_TURSO_AUTH_TOKEN` e substituindo o prefixo por `MARECHAL`, `GUAIRA`, `PALOTINA` e `MATELANDIA`. Defina `CONCRESUPER_MULTI_UNIT=true` depois de verificar as conexões.

Na primeira inicialização, os usuários existentes recebem Cascavel como unidade. Programador, gerentes, controle de logística e manutenção podem trocar de filial com as permissões de seus perfis. O cadastro de vendedores define uma única unidade. As equipes e equipamentos ficam no banco da filial informada no cadastro. As bases Pacaembu e Aeroporto continuam como filtros dentro de uma unidade.

A entrada serverless e as regras de configuração são testadas localmente, assim como a persistência entre reinícios, os conflitos concorrentes e o fluxo no navegador. Isso **não equivale a uma implantação já feita na Vercel**: o banco remoto e a URL real precisam ser verificados após a conexão das contas e a publicação.

Sem acesso conectado ao projeto da Vercel e sem o endereço/token do banco próprio, não é possível efetuar ou validar a publicação remota. O projeto anterior permanece independente.
