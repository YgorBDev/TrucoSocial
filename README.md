# TrucoSocial

Rede social de truco com interface React responsiva, API Spring Boot e persistência PostgreSQL no Supabase. Cadastro, login e demais dados dependem do backend e são persistidos no banco; não há modo de demonstração nem contas locais.

## Requisitos

- Node.js 20 ou superior.
- Java 21.
- Banco PostgreSQL (Supabase recomendado).

## Configurar Supabase e Spring Boot

1. Crie um projeto no Supabase.
2. No **SQL Editor**, execute `supabase/schema.sql` para criar as tabelas necessárias. Não execute scripts de dados de demonstração.
3. Em `backend/.env.local`, configure `DATABASE_PASSWORD` com a senha do banco e `SUPABASE_SERVICE_ROLE_KEY` com a chave `service_role` do projeto para habilitar o upload de fotos. Esse arquivo local está ignorado pelo Git; mantenha a chave somente no backend e nunca a envie ao frontend.
4. Inicie o backend a partir da pasta `backend`:

   ```powershell
   cd backend
   .\mvnw.cmd spring-boot:run
   ```

5. Em outro terminal, na raiz, inicie a interface:

   ```powershell
   npm install
   npm run dev
   ```

6. Abra `http://localhost:5173` e crie uma conta. O cadastro é gravado em `usuarios`; depois, use o e-mail e a senha cadastrados para entrar.

O backend usa sessões HTTP com senha protegida por BCrypt e mantém as credenciais do Supabase somente no servidor. A integração de Storage aceita fotos JPEG, PNG e WebP de até 4 MB. Para produção, configure HTTPS, `COOKIE_SECURE=true` e a origem real do frontend em `APP_CORS_ORIGINS`.
Sem `VITE_API_URL`, ou sem conexão funcional do backend ao PostgreSQL, o cadastro e o login permanecem indisponíveis e nenhum usuário é criado localmente.

## Principais rotas da API

- `POST /api/auth/cadastro`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET /api/usuarios`, `PATCH /api/usuarios/me` (atualizar nome), `GET /api/publicacoes`, `POST /api/publicacoes`
- `POST` / `DELETE /api/publicacoes/{id}/curtidas`
- `POST /api/comentarios`, `POST` / `DELETE /api/usuarios/{id}/seguidores`
- `GET /api/notificacoes`, `GET` / `POST /api/partidas`, `POST /api/desafios`
- `POST /api/imagenes` para envio de imagens ao Supabase Storage

## Requisitos atendidos do PDF

- Cadastro de usuário com validação.
- Configurações para atualizar o nome, alterar a foto de perfil e sair da conta.
- Upload de fotos nas publicações e alteração da foto de perfil.
- Pesquisa por jogador, apelido e cidade.
- Seguir e deixar de seguir jogadores.
- Curtidas, comentários e compartilhamento de publicações.
- Usuários e demais dados persistidos no Supabase PostgreSQL; imagens no Supabase Storage.
