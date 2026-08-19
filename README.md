# Meira Planner v2

Seu mini sistema de trabalho + agenda + financeiro.

## O que ele faz
- Login privado
- Clientes
- Trabalhos com data, horário, local, serviço e status
- Valor total + valor já recebido
- Calcula automaticamente o restante a receber
- Marca trabalho como pago
- Agenda mensal
- Saídas/despesas
- Dashboard mensal
- Funciona localmente sem Supabase
- Com Supabase, sincroniza entre iPhone e Mac
- Preparado para "Adicionar à Tela de Início" no iPhone

## Antes de conectar o banco
Sem Supabase, o app entra em "modo local". Ele funciona, mas os dados ficam só naquele navegador.

## Conectar ao Supabase
1. Crie um projeto no Supabase.
2. No projeto, abra SQL Editor.
3. Cole TODO o arquivo `supabase-schema.sql` e execute.
4. Em Settings / API (ou Connect), copie:
   - Project URL
   - Publishable key (em projetos antigos pode aparecer como anon key)
5. Crie um arquivo chamado `.env` na raiz do projeto:
   VITE_SUPABASE_URL=...
   VITE_SUPABASE_PUBLISHABLE_KEY=...
6. Rode novamente o app.
7. Na primeira tela, escolha "Criar conta".
8. Se o Supabase exigir confirmação de e-mail, confirme o e-mail antes de entrar.

## Rodar no Mac
Você precisa ter Node.js instalado.

No Terminal:
cd /caminho/para/meira-planner-v2
npm install
npm run dev

O Terminal mostrará um endereço local, normalmente http://localhost:5173

## Publicar
Recomendação: GitHub + Vercel.
- coloque esta pasta em um repositório privado no GitHub
- importe o repositório na Vercel
- adicione as variáveis VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY
- faça o deploy

## iPhone
Abra o endereço publicado no Safari.
Toque em Compartilhar > Adicionar à Tela de Início.
O Meira Planner abrirá em uma janela própria, como um web app.
