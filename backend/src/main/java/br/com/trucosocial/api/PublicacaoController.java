package br.com.trucosocial.api;

import br.com.trucosocial.data.TrucoRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
public class PublicacaoController {
    private final TrucoRepository repository;

    public PublicacaoController(TrucoRepository repository) {
        this.repository = repository;
    }

    @GetMapping("/publicacoes")
    public List<ApiModels.PostResponse> list(HttpServletRequest request) {
        return repository.listPosts(null, optionalUserId(request));
    }

    @GetMapping("/usuarios/{id}/publicacoes")
    public List<ApiModels.PostResponse> byUser(
        @PathVariable String id,
        HttpServletRequest request
    ) {
        return repository.listPosts(id, optionalUserId(request));
    }

    @PostMapping("/publicacoes")
    public ApiModels.PostResponse create(
        @Valid @RequestBody ApiModels.CreatePostRequest body,
        HttpServletRequest request
    ) {
        return repository.createPost(UsuarioController.currentUserId(request), body);
    }

    @PostMapping("/publicacoes/{id}/curtidas")
    public ResponseEntity<Void> like(@PathVariable String id, HttpServletRequest request) {
        repository.toggleLike(id, UsuarioController.currentUserId(request), true);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/publicacoes/{id}/curtidas")
    public ResponseEntity<Void> unlike(@PathVariable String id, HttpServletRequest request) {
        repository.toggleLike(id, UsuarioController.currentUserId(request), false);
        return ResponseEntity.noContent().build();
    }

    private static String optionalUserId(HttpServletRequest request) {
        return request.getSession(false) == null
            ? null
            : (String) request.getSession(false).getAttribute("usuarioId");
    }
}
