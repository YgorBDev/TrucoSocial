package br.com.trucosocial.api;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;
import java.util.List;

public final class ApiModels {
    private ApiModels() {}

    public record RegisterRequest(
        @NotBlank @Size(max = 100) String nome,
        @NotBlank @Size(max = 24) String apelido,
        @NotBlank @Email @Size(max = 255) String email,
        @NotBlank @Size(min = 8, max = 72) String senha,
        @Size(max = 100) String cidade,
        @Size(max = 2) String estado
    ) {}

    public record LoginRequest(@NotBlank @Email String email, @NotBlank String senha) {}

    public record UserResponse(
        String id, String name, String handle, String city, String avatar,
        String bio, String preferredMode, String level, long followers, long following
    ) {}

    public record CreatePostRequest(
        @NotBlank String usuarioId,
        @Size(max = 2000) String conteudo,
        @Size(max = 1000) String imagemUrl
    ) {}

    public record CreateCommentRequest(
        @NotBlank String publicacaoId,
        @NotBlank String usuarioId,
        @NotBlank @Size(max = 1000) String conteudo
    ) {}

    public record UserSummary(String id, String name, String handle, String avatar) {}

    public record CommentResponse(String id, String userId, String text, String time) {}

    public record PostResponse(
        String id, String userId, String place, String time, String caption, String image,
        String imageAlt, long likes, boolean liked, List<CommentResponse> comments
    ) {}

    public record FollowRequest(@NotBlank String seguidorId) {}
    public record LikeRequest(@NotBlank String usuarioId) {}

    public record GameRequest(
        @NotBlank String criadorId,
        @Size(max = 500) String jogadores,
        @NotBlank @Size(max = 100) String duplaVencedora,
        @Size(max = 100) String resultado,
        @Size(max = 1000) String fotoUrl
    ) {}

    public record GameResponse(
        String id, String criadorId, String jogadores, String duplaVencedora,
        String resultado, String fotoUrl, OffsetDateTime criadoEm
    ) {}

    public record ChallengeRequest(
        @NotBlank String parceiroId,
        @NotBlank @Size(max = 300) String mensagem
    ) {}

    public record ChallengeResponse(
        String id, String criadorId, String parceiroId, String mensagem,
        String status, OffsetDateTime criadoEm
    ) {}

    public record UpdatePhotoRequest(@NotBlank @Size(max = 1000) String fotoUrl) {}

    public record UpdateNameRequest(@NotBlank @Size(max = 100) String nome) {}

    public record NotificationResponse(
        String id, String userId, String action, String time, boolean read, String type
    ) {}

    public record ErrorResponse(String message) {}
}
