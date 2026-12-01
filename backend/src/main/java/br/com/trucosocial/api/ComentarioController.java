package br.com.trucosocial.api;

import br.com.trucosocial.data.TrucoRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/comentarios")
public class ComentarioController {
    private final TrucoRepository repository;

    public ComentarioController(TrucoRepository repository) {
        this.repository = repository;
    }

    @PostMapping
    public ApiModels.CommentResponse create(
        @Valid @RequestBody ApiModels.CreateCommentRequest body,
        HttpServletRequest request
    ) {
        return repository.createComment(
            body.publicacaoId(),
            UsuarioController.currentUserId(request),
            body.conteudo()
        );
    }
}
