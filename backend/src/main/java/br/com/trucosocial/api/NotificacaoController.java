package br.com.trucosocial.api;

import br.com.trucosocial.data.TrucoRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/notificacoes")
public class NotificacaoController {
    private final TrucoRepository repository;

    public NotificacaoController(TrucoRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<ApiModels.NotificationResponse> list(HttpServletRequest request) {
        return repository.listNotifications(UsuarioController.currentUserId(request));
    }

    @PostMapping("/lidas")
    public ResponseEntity<Void> markRead(HttpServletRequest request) {
        repository.markNotificationsRead(UsuarioController.currentUserId(request));
        return ResponseEntity.noContent().build();
    }
}
