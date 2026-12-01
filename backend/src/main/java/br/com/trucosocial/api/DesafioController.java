package br.com.trucosocial.api;

import br.com.trucosocial.data.TrucoRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/desafios")
public class DesafioController {
    private final TrucoRepository repository;

    public DesafioController(TrucoRepository repository) {
        this.repository = repository;
    }

    @PostMapping
    public ApiModels.ChallengeResponse create(
        @Valid @RequestBody ApiModels.ChallengeRequest body,
        HttpServletRequest request
    ) {
        return repository.createChallenge(UsuarioController.currentUserId(request), body);
    }
}
