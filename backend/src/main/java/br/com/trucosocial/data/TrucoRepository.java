package br.com.trucosocial.data;

import br.com.trucosocial.api.ApiModels;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.sql.ResultSet;
import java.sql.Timestamp;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;

@Repository
public class TrucoRepository {
    private final JdbcTemplate jdbc;

    public TrucoRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public record Credentials(String id, String passwordHash) {}

    private final RowMapper<ApiModels.UserResponse> userMapper = (rs, row) -> new ApiModels.UserResponse(
        rs.getString("id"),
        rs.getString("nome"),
        "@" + rs.getString("apelido"),
        city(rs.getString("cidade"), rs.getString("estado")),
        avatar(rs.getString("foto_url"), rs.getString("nome")),
        rs.getString("bio"),
        rs.getString("modalidade_preferida"),
        rs.getString("nivel_experiencia"),
        rs.getLong("seguidores"),
        rs.getLong("seguindo")
    );

    public List<ApiModels.UserResponse> listUsers() {
        return jdbc.query("""
            SELECT u.id, u.nome, u.apelido, u.cidade, u.estado, u.foto_url, u.bio,
                   u.modalidade_preferida,
                   u.nivel_experiencia,
                   (SELECT count(*) FROM seguidores s WHERE s.seguido_id = u.id) AS seguidores,
                   (SELECT count(*) FROM seguidores s WHERE s.seguidor_id = u.id) AS seguindo
              FROM usuarios u
             ORDER BY seguidores DESC, u.criado_em DESC
            """, userMapper);
    }

    public ApiModels.UserResponse userById(String id) {
        List<ApiModels.UserResponse> users = jdbc.query("""
            SELECT u.id, u.nome, u.apelido, u.cidade, u.estado, u.foto_url, u.bio,
                   u.modalidade_preferida,
                   u.nivel_experiencia,
                   (SELECT count(*) FROM seguidores s WHERE s.seguido_id = u.id) AS seguidores,
                   (SELECT count(*) FROM seguidores s WHERE s.seguidor_id = u.id) AS seguindo
              FROM usuarios u WHERE u.id = ?
            """, userMapper, uuid(id));
        if (users.isEmpty()) throw new IllegalArgumentException("Jogador não encontrado.");
        return users.getFirst();
    }

    public Credentials credentialsByEmail(String email) {
        List<Credentials> rows = jdbc.query(
            "SELECT id, senha_hash FROM usuarios WHERE lower(email) = lower(?)",
            (rs, row) -> new Credentials(rs.getString("id"), rs.getString("senha_hash")),
            email.trim()
        );
        return rows.isEmpty() ? null : rows.getFirst();
    }

    public ApiModels.UserResponse createUser(ApiModels.RegisterRequest request, String passwordHash) {
        try {
            jdbc.update("""
                INSERT INTO usuarios (nome, apelido, email, senha_hash, cidade, estado)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                request.nome().trim(),
                normalizeHandle(request.apelido()),
                request.email().trim().toLowerCase(),
                passwordHash,
                clean(request.cidade()),
                clean(request.estado()).toUpperCase()
            );
        } catch (DuplicateKeyException exception) {
            throw new IllegalArgumentException("Esse e-mail ou apelido já está cadastrado.");
        }
        return userByEmail(request.email());
    }

    public ApiModels.UserResponse userByEmail(String email) {
        List<ApiModels.UserResponse> users = jdbc.query("""
            SELECT u.id, u.nome, u.apelido, u.cidade, u.estado, u.foto_url, u.bio,
                   u.modalidade_preferida,
                   u.nivel_experiencia,
                   (SELECT count(*) FROM seguidores s WHERE s.seguido_id = u.id) AS seguidores,
                   (SELECT count(*) FROM seguidores s WHERE s.seguidor_id = u.id) AS seguindo
              FROM usuarios u WHERE lower(u.email) = lower(?)
            """, userMapper, email.trim());
        if (users.isEmpty()) throw new IllegalArgumentException("Conta não encontrada.");
        return users.getFirst();
    }

    public ApiModels.UserResponse updatePhoto(String userId, String photoUrl) {
        jdbc.update("UPDATE usuarios SET foto_url = ? WHERE id = ?", photoUrl.trim(), uuid(userId));
        return userById(userId);
    }

    public ApiModels.UserResponse updateName(String userId, String name) {
        jdbc.update("UPDATE usuarios SET nome = ? WHERE id = ?", name.trim(), uuid(userId));
        return userById(userId);
    }

    public List<String> listFollowing(String userId) {
        return jdbc.query(
            "SELECT seguido_id FROM seguidores WHERE seguidor_id = ? ORDER BY criado_em DESC",
            (rs, row) -> rs.getObject("seguido_id", UUID.class).toString(),
            uuid(userId)
        );
    }

    public List<ApiModels.PostResponse> listPosts(String userId, String viewerId) {
        String sql = """
            SELECT p.id, p.usuario_id, p.texto, p.imagem_url, p.criado_em,
                   u.nome, u.apelido, u.foto_url, u.cidade, u.estado,
                   (SELECT count(*) FROM curtidas c WHERE c.publicacao_id = p.id) AS curtidas,
                   EXISTS (
                       SELECT 1 FROM curtidas c
                        WHERE c.publicacao_id = p.id AND c.usuario_id = ?
                   ) AS curtida_pelo_usuario
              FROM publicacoes p
              JOIN usuarios u ON u.id = p.usuario_id
             """ + (userId == null ? "" : " WHERE p.usuario_id = ? ") + " ORDER BY p.criado_em DESC";

        RowMapper<ApiModels.PostResponse> mapper = (rs, row) -> {
            UUID postId = rs.getObject("id", UUID.class);
            return new ApiModels.PostResponse(
                postId.toString(),
                rs.getObject("usuario_id", UUID.class).toString(),
                city(rs.getString("cidade"), rs.getString("estado")),
                relativeTime(rs.getTimestamp("criado_em")),
                rs.getString("texto"),
                rs.getString("imagem_url"),
                "Foto compartilhada pela comunidade TrucoSocial",
                rs.getLong("curtidas"),
                rs.getBoolean("curtida_pelo_usuario"),
                listComments(postId)
            );
        };
        if (userId == null) return jdbc.query(sql, mapper, nullableUuid(viewerId));
        return jdbc.query(sql, mapper, nullableUuid(viewerId), uuid(userId));
    }

    public ApiModels.PostResponse createPost(String userId, ApiModels.CreatePostRequest request) {
        if ((request.conteudo() == null || request.conteudo().isBlank())
            && (request.imagemUrl() == null || request.imagemUrl().isBlank())) {
            throw new IllegalArgumentException("Adicione um texto ou uma imagem à publicação.");
        }
        UUID id = jdbc.queryForObject("""
            INSERT INTO publicacoes (usuario_id, texto, imagem_url)
            VALUES (?, ?, ?)
            RETURNING id
            """, UUID.class, uuid(userId), clean(request.conteudo()), clean(request.imagemUrl()));
        return listPosts(null, userId).stream()
            .filter(post -> post.id().equals(id.toString()))
            .findFirst()
            .orElseThrow(() -> new IllegalStateException("A publicação foi salva, mas não pôde ser carregada."));
    }

    @Transactional
    public void toggleLike(String postId, String userId, boolean liked) {
        if (liked) {
            int inserted = jdbc.update("""
                INSERT INTO curtidas (publicacao_id, usuario_id)
                VALUES (?, ?)
                ON CONFLICT (publicacao_id, usuario_id) DO NOTHING
                """, uuid(postId), uuid(userId));
            if (inserted > 0) notifyPostOwner(postId, userId, "like", "curtiu sua publicação.");
        } else {
            jdbc.update("DELETE FROM curtidas WHERE publicacao_id = ? AND usuario_id = ?", uuid(postId), uuid(userId));
        }
    }

    @Transactional
    public ApiModels.CommentResponse createComment(String postId, String userId, String text) {
        UUID commentId = jdbc.queryForObject("""
            INSERT INTO comentarios (publicacao_id, usuario_id, conteudo)
            VALUES (?, ?, ?)
            RETURNING id
            """, UUID.class, uuid(postId), uuid(userId), text.trim());
        notifyPostOwner(postId, userId, "comment", "comentou: “" + text.trim() + "”");
        return jdbc.queryForObject("""
            SELECT id, usuario_id, conteudo, criado_em
              FROM comentarios WHERE id = ?
            """, (rs, row) -> new ApiModels.CommentResponse(
                rs.getObject("id", UUID.class).toString(),
                rs.getObject("usuario_id", UUID.class).toString(),
                rs.getString("conteudo"),
                relativeTime(rs.getTimestamp("criado_em"))
            ), commentId);
    }

    @Transactional
    public void follow(String followerId, String followedId, boolean following) {
        UUID follower = uuid(followerId);
        UUID followed = uuid(followedId);
        if (follower.equals(followed)) throw new IllegalArgumentException("Você não pode seguir sua própria conta.");
        if (following) {
            int inserted = jdbc.update("""
                INSERT INTO seguidores (seguidor_id, seguido_id)
                VALUES (?, ?)
                ON CONFLICT (seguidor_id, seguido_id) DO NOTHING
                """, follower, followed);
            if (inserted > 0) {
                jdbc.update("""
                    INSERT INTO notificacoes (destinatario_id, ator_id, tipo, mensagem)
                    VALUES (?, ?, 'follow', 'começou a seguir você.')
                    """, followed, follower);
            }
        } else {
            jdbc.update("DELETE FROM seguidores WHERE seguidor_id = ? AND seguido_id = ?", follower, followed);
        }
    }

    public List<ApiModels.NotificationResponse> listNotifications(String userId) {
        return jdbc.query("""
            SELECT n.id, n.ator_id, n.mensagem, n.tipo, n.lida, n.criado_em
              FROM notificacoes n
             WHERE n.destinatario_id = ?
             ORDER BY n.criado_em DESC
             LIMIT 100
            """, (rs, row) -> new ApiModels.NotificationResponse(
                rs.getObject("id", UUID.class).toString(),
                rs.getObject("ator_id", UUID.class).toString(),
                rs.getString("mensagem"),
                relativeTime(rs.getTimestamp("criado_em")),
                rs.getBoolean("lida"),
                rs.getString("tipo")
            ), uuid(userId));
    }

    public void markNotificationsRead(String userId) {
        jdbc.update("UPDATE notificacoes SET lida = true WHERE destinatario_id = ?", uuid(userId));
    }

    public List<ApiModels.GameResponse> listGames() {
        return jdbc.query("""
            SELECT id, criador_id, jogadores, dupla_vencedora, resultado, foto_url, criado_em
              FROM partidas ORDER BY criado_em DESC LIMIT 50
            """, (rs, row) -> new ApiModels.GameResponse(
                rs.getObject("id", UUID.class).toString(),
                rs.getObject("criador_id", UUID.class).toString(),
                rs.getString("jogadores"),
                rs.getString("dupla_vencedora"),
                rs.getString("resultado"),
                rs.getString("foto_url"),
                rs.getObject("criado_em", OffsetDateTime.class)
            ));
    }

    public ApiModels.GameResponse createGame(String userId, ApiModels.GameRequest request) {
        UUID gameId = jdbc.queryForObject("""
            INSERT INTO partidas (criador_id, jogadores, dupla_vencedora, resultado, foto_url)
            VALUES (?, ?, ?, ?, ?)
            RETURNING id
            """, UUID.class, uuid(userId), clean(request.jogadores()), request.duplaVencedora().trim(),
            clean(request.resultado()), clean(request.fotoUrl()));
        return jdbc.queryForObject("""
            SELECT id, criador_id, jogadores, dupla_vencedora, resultado, foto_url, criado_em
              FROM partidas WHERE id = ?
            """, (rs, row) -> new ApiModels.GameResponse(
                rs.getObject("id", UUID.class).toString(),
                rs.getObject("criador_id", UUID.class).toString(),
                rs.getString("jogadores"),
                rs.getString("dupla_vencedora"),
                rs.getString("resultado"),
                rs.getString("foto_url"),
                rs.getObject("criado_em", OffsetDateTime.class)
            ), gameId);
    }

    @Transactional
    public ApiModels.ChallengeResponse createChallenge(String userId, ApiModels.ChallengeRequest request) {
        UUID creator = uuid(userId);
        UUID partner = uuid(request.parceiroId());
        if (creator.equals(partner)) throw new IllegalArgumentException("Escolha outra pessoa para o desafio.");
        UUID challengeId = jdbc.queryForObject("""
            INSERT INTO desafios (criador_id, parceiro_id, mensagem)
            VALUES (?, ?, ?)
            RETURNING id
            """, UUID.class, creator, partner, request.mensagem().trim());
        jdbc.update("""
            INSERT INTO notificacoes (destinatario_id, ator_id, tipo, mensagem)
            VALUES (?, ?, 'challenge', ?)
            """, partner, creator, "te desafiou para uma partida amistosa.");
        return jdbc.queryForObject("""
            SELECT id, criador_id, parceiro_id, mensagem, status, criado_em
              FROM desafios WHERE id = ?
            """, (rs, row) -> new ApiModels.ChallengeResponse(
                rs.getObject("id", UUID.class).toString(),
                rs.getObject("criador_id", UUID.class).toString(),
                rs.getObject("parceiro_id", UUID.class).toString(),
                rs.getString("mensagem"),
                rs.getString("status"),
                rs.getObject("criado_em", OffsetDateTime.class)
            ), challengeId);
    }

    private List<ApiModels.CommentResponse> listComments(UUID postId) {
        return jdbc.query("""
            SELECT id, usuario_id, conteudo, criado_em
              FROM comentarios WHERE publicacao_id = ?
             ORDER BY criado_em ASC LIMIT 50
            """, (rs, row) -> new ApiModels.CommentResponse(
                rs.getObject("id", UUID.class).toString(),
                rs.getObject("usuario_id", UUID.class).toString(),
                rs.getString("conteudo"),
                relativeTime(rs.getTimestamp("criado_em"))
            ), postId);
    }

    private void notifyPostOwner(String postId, String actorId, String type, String message) {
        jdbc.update("""
            INSERT INTO notificacoes (destinatario_id, ator_id, publicacao_id, tipo, mensagem)
            SELECT usuario_id, ?, ?, ?, ?
              FROM publicacoes WHERE id = ? AND usuario_id <> ?
            """, uuid(actorId), uuid(postId), type, message, uuid(postId), uuid(actorId));
    }

    private static UUID uuid(String value) {
        try {
            return UUID.fromString(value);
        } catch (IllegalArgumentException | NullPointerException exception) {
            throw new IllegalArgumentException("Identificador inválido.");
        }
    }

    private static UUID nullableUuid(String value) {
        if (value == null || value.isBlank()) return null;
        return uuid(value);
    }

    private static String normalizeHandle(String value) {
        String handle = value.trim().replaceFirst("^@", "").toLowerCase();
        if (!handle.matches("[a-z0-9._]{3,24}")) {
            throw new IllegalArgumentException("O apelido deve ter de 3 a 24 letras, números, pontos ou underlines.");
        }
        return handle;
    }

    private static String clean(String value) {
        return value == null ? "" : value.trim();
    }

    private static String city(String city, String state) {
        if (city == null || city.isBlank()) return "Brasil";
        return state == null || state.isBlank() ? city : city + ", " + state;
    }

    private static String avatar(String url, String name) {
        if (url != null && !url.isBlank()) return url;
        return "https://ui-avatars.com/api/?name=" + java.net.URLEncoder.encode(name, java.nio.charset.StandardCharsets.UTF_8)
            + "&background=1f7048&color=fff";
    }

    private static String relativeTime(Timestamp timestamp) {
        long minutes = Math.max(0, (System.currentTimeMillis() - timestamp.getTime()) / 60_000);
        if (minutes < 1) return "agora mesmo";
        if (minutes < 60) return "há " + minutes + " min";
        long hours = minutes / 60;
        if (hours < 24) return "há " + hours + (hours == 1 ? " h" : " h");
        long days = hours / 24;
        return "há " + days + (days == 1 ? " dia" : " dias");
    }
}
