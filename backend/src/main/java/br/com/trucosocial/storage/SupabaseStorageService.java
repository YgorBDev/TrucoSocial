package br.com.trucosocial.storage;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import java.util.UUID;

@Service
public class SupabaseStorageService {
    private final RestClient restClient;
    private final String supabaseUrl;
    private final String serviceRoleKey;
    private final String bucket;

    public SupabaseStorageService(
        RestClient.Builder builder,
        @Value("${app.supabase.url}") String supabaseUrl,
        @Value("${app.supabase.service-role-key}") String serviceRoleKey,
        @Value("${app.supabase.bucket}") String bucket
    ) {
        this.restClient = builder.build();
        this.supabaseUrl = supabaseUrl.replaceAll("/$", "");
        this.serviceRoleKey = serviceRoleKey;
        this.bucket = bucket;
    }

    public String upload(byte[] contents, String contentType) {
        if (supabaseUrl.isBlank() || serviceRoleKey.isBlank()) {
            throw new ResponseStatusException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Configure SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no backend para enviar fotos."
            );
        }
        String extension = switch (contentType) {
            case "image/jpeg" -> "jpg";
            case "image/png" -> "png";
            case "image/webp" -> "webp";
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Formato de imagem não suportado.");
        };
        String path = UUID.randomUUID() + "." + extension;
        try {
            restClient.post()
                .uri(supabaseUrl + "/storage/v1/object/" + bucket + "/" + path)
                .header("Authorization", "Bearer " + serviceRoleKey)
                .header("apikey", serviceRoleKey)
                .contentType(MediaType.parseMediaType(contentType))
                .body(contents)
                .retrieve()
                .toBodilessEntity();
        } catch (org.springframework.web.client.RestClientException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "O armazenamento de fotos do Supabase não respondeu.");
        }
        return supabaseUrl + "/storage/v1/object/public/" + bucket + "/" + path;
    }
}
