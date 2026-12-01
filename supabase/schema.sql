CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS usuarios (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    nome varchar(100) NOT NULL,
    apelido varchar(24) NOT NULL UNIQUE,
    email varchar(255) NOT NULL UNIQUE,
    senha_hash varchar(100),
    foto_url text,
    bio varchar(280) NOT NULL DEFAULT 'Novo por aqui. Quem aceita um truco?',
    cidade varchar(100) NOT NULL DEFAULT '',
    estado char(2) NOT NULL DEFAULT '',
    modalidade_preferida varchar(40) NOT NULL DEFAULT 'Truco Paulista',
    nivel_experiencia varchar(40) NOT NULL DEFAULT 'Calouro da Mesa',
    criado_em timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT usuarios_apelido_formato CHECK (apelido ~ '^[a-z0-9._]{3,24}$')
);

CREATE TABLE IF NOT EXISTS publicacoes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id uuid NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    texto varchar(2000) NOT NULL DEFAULT '',
    imagem_url text,
    criado_em timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT publicacao_com_conteudo CHECK (length(trim(texto)) > 0 OR imagem_url IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS comentarios (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    publicacao_id uuid NOT NULL REFERENCES publicacoes(id) ON DELETE CASCADE,
    usuario_id uuid NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    conteudo varchar(1000) NOT NULL CHECK (length(trim(conteudo)) > 0),
    criado_em timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS curtidas (
    publicacao_id uuid NOT NULL REFERENCES publicacoes(id) ON DELETE CASCADE,
    usuario_id uuid NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    criado_em timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (publicacao_id, usuario_id)
);

CREATE TABLE IF NOT EXISTS seguidores (
    seguidor_id uuid NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    seguido_id uuid NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    criado_em timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (seguidor_id, seguido_id),
    CONSTRAINT seguidores_nao_proprios CHECK (seguidor_id <> seguido_id)
);

CREATE TABLE IF NOT EXISTS partidas (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    criador_id uuid NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    jogadores varchar(500) NOT NULL DEFAULT '',
    dupla_vencedora varchar(100) NOT NULL,
    resultado varchar(100) NOT NULL DEFAULT '',
    foto_url text,
    criado_em timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS desafios (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    criador_id uuid NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    parceiro_id uuid NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    mensagem varchar(300) NOT NULL,
    status varchar(20) NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'aceito', 'recusado')),
    criado_em timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT desafio_nao_proprio CHECK (criador_id <> parceiro_id)
);

CREATE TABLE IF NOT EXISTS notificacoes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    destinatario_id uuid NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    ator_id uuid NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    publicacao_id uuid REFERENCES publicacoes(id) ON DELETE CASCADE,
    tipo varchar(20) NOT NULL CHECK (tipo IN ('follow', 'like', 'comment', 'challenge')),
    mensagem varchar(300) NOT NULL,
    lida boolean NOT NULL DEFAULT false,
    criado_em timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS publicacoes_criado_em_idx ON publicacoes (criado_em DESC);
CREATE INDEX IF NOT EXISTS publicacoes_usuario_id_idx ON publicacoes (usuario_id, criado_em DESC);
CREATE INDEX IF NOT EXISTS comentarios_publicacao_idx ON comentarios (publicacao_id, criado_em);
CREATE INDEX IF NOT EXISTS seguidores_seguido_idx ON seguidores (seguido_id);
CREATE INDEX IF NOT EXISTS notificacoes_destinatario_idx ON notificacoes (destinatario_id, criado_em DESC);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('truco-fotos', 'truco-fotos', true, 4194304, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE SET
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;
