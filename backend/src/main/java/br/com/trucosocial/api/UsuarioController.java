package br.com.trucosocial.api;

import br.com.trucosocial.data.TrucoRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
public class UsuarioController {
    private final TrucoRepository repository;

    public UsuarioController(TrucoRepository repository) {
        this.repository = repository;
    }

    @GetMapping("/usuarios")
    public List<ApiModels.UserResponse> users() {
        return repository.listUsers();
    }

    @GetMapping("/usuarios/{id}")
    public ApiModels.UserResponse user(@PathVariable String id) {
        return repository.userById(id);
    }

    @PostMapping("/usuarios/me/foto")
    public ApiModels.UserResponse updatePhoto(
        @Valid @RequestBody ApiModels.UpdatePhotoRequest body,
        HttpServletRequest request
    ) {
        return repository.updatePhoto(currentUserId(request), body.fotoUrl());
    }

    @PatchMapping("/usuarios/me")
    public ApiModels.UserResponse updateName(
        @Valid @RequestBody ApiModels.UpdateNameRequest body,
        HttpServletRequest request
    ) {
        return repository.updateName(currentUserId(request), body.nome());
    }

    @GetMapping("/seguidores")
    public List<String> following(HttpServletRequest request) {
        return repository.listFollowing(currentUserId(request));
    }

    @PostMapping("/usuarios/{id}/seguidores")
    public ResponseEntity<Void> follow(
        @PathVariable String id,
        @Valid @RequestBody ApiModels.FollowRequest ignoredRequestBody,
        HttpServletRequest request
    ) {
        repository.follow(currentUserId(request), id, true);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/usuarios/{id}/seguidores")
    public ResponseEntity<Void> unfollow(
        @PathVariable String id,
        @Valid @RequestBody ApiModels.FollowRequest ignoredRequestBody,
        HttpServletRequest request
    ) {
        repository.follow(currentUserId(request), id, false);
        return ResponseEntity.noContent().build();
    }

    static String currentUserId(HttpServletRequest request) {
        return (String) request.getSession(false).getAttribute("usuarioId");
    }
}
