package br.com.trucosocial.api;

import br.com.trucosocial.data.TrucoRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/partidas")
public class PartidaController {
    private final TrucoRepository repository;

    public PartidaController(TrucoRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<ApiModels.GameResponse> list() {
        return repository.listGames();
    }

    @PostMapping
    public ApiModels.GameResponse create(
        @Valid @RequestBody ApiModels.GameRequest body,
        HttpServletRequest request
    ) {
        return repository.createGame(UsuarioController.currentUserId(request), body);
    }
}
