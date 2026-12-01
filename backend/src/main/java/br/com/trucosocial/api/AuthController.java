package br.com.trucosocial.api;

import br.com.trucosocial.data.TrucoRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final TrucoRepository repository;
    private final PasswordEncoder passwordEncoder;

    public AuthController(TrucoRepository repository, PasswordEncoder passwordEncoder) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
    }

    @PostMapping("/cadastro")
    public ApiModels.UserResponse register(
        @Valid @RequestBody ApiModels.RegisterRequest request,
        HttpServletRequest servletRequest
    ) {
        ApiModels.UserResponse user = repository.createUser(request, passwordEncoder.encode(request.senha()));
        startSession(servletRequest, user.id());
        return user;
    }

    @PostMapping("/login")
    public ApiModels.UserResponse login(
        @Valid @RequestBody ApiModels.LoginRequest request,
        HttpServletRequest servletRequest
    ) {
        TrucoRepository.Credentials credentials = repository.credentialsByEmail(request.email());
        if (credentials == null || credentials.passwordHash() == null
            || !passwordEncoder.matches(request.senha(), credentials.passwordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "E-mail ou senha inválidos.");
        }
        startSession(servletRequest, credentials.id());
        return repository.userById(credentials.id());
    }

    @org.springframework.web.bind.annotation.GetMapping("/me")
    public ResponseEntity<ApiModels.UserResponse> currentUser(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session == null || session.getAttribute("usuarioId") == null) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.ok(repository.userById((String) session.getAttribute("usuarioId")));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null) session.invalidate();
        SecurityContextHolder.clearContext();
        return ResponseEntity.noContent().build();
    }

    private static void startSession(HttpServletRequest request, String userId) {
        HttpSession session = request.getSession(true);
        session.setAttribute("usuarioId", userId);
        session.setMaxInactiveInterval(7 * 24 * 60 * 60);
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(new UsernamePasswordAuthenticationToken(
            userId,
            null,
            AuthorityUtils.createAuthorityList("ROLE_USER")
        ));
        SecurityContextHolder.setContext(context);
        session.setAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY, context);
    }
}
