package br.com.trucosocial.api;

import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

@RestControllerAdvice
public class ApiExceptionHandler {
    @ExceptionHandler(IllegalArgumentException.class)
    ResponseEntity<ApiModels.ErrorResponse> invalidInput(IllegalArgumentException exception) {
        return ResponseEntity.badRequest().body(new ApiModels.ErrorResponse(exception.getMessage()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<ApiModels.ErrorResponse> invalidFields(MethodArgumentNotValidException exception) {
        String message = exception.getBindingResult().getFieldErrors().stream()
            .findFirst()
            .map(error -> "Verifique o campo “" + error.getField() + "”.")
            .orElse("Os dados enviados são inválidos.");
        return ResponseEntity.badRequest().body(new ApiModels.ErrorResponse(message));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<ApiModels.ErrorResponse> unreadableBody() {
        return ResponseEntity.badRequest().body(new ApiModels.ErrorResponse("O formato dos dados enviados é inválido."));
    }

    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<ApiModels.ErrorResponse> knownError(ResponseStatusException exception) {
        HttpStatus status = HttpStatus.valueOf(exception.getStatusCode().value());
        return ResponseEntity.status(status).body(new ApiModels.ErrorResponse(exception.getReason()));
    }

    @ExceptionHandler(org.springframework.web.multipart.MaxUploadSizeExceededException.class)
    ResponseEntity<ApiModels.ErrorResponse> uploadTooLarge() {
        return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE)
            .body(new ApiModels.ErrorResponse("A imagem deve ter no máximo 4 MB."));
    }

    @ExceptionHandler(DataAccessException.class)
    ResponseEntity<ApiModels.ErrorResponse> databaseError(DataAccessException exception) {
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
            .body(new ApiModels.ErrorResponse("Não foi possível acessar o banco de dados. Verifique a conexão e tente novamente."));
    }
}
