package kz.astanait.incubator.pitch;

import java.nio.charset.StandardCharsets;
import java.util.UUID;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import kz.astanait.incubator.auth.CurrentUser;
import kz.astanait.incubator.pitch.dto.PitchResponse;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/projects/{projectId}/pitch")
@Tag(name = "Питч")
public class PitchController {

    public static final String PPTX_VALUE =
            "application/vnd.openxmlformats-officedocument.presentationml.presentation";
    public static final MediaType PPTX = MediaType.parseMediaType(PPTX_VALUE);

    private final PitchService pitchService;
    private final CurrentUser currentUser;

    public PitchController(PitchService pitchService, CurrentUser currentUser) {
        this.pitchService = pitchService;
        this.currentUser = currentUser;
    }

    @PostMapping
    @Operation(operationId = "startPitch", summary = "Сгенерировать питч своего проекта",
            description = "202 и статус PENDING: генерация запущена, опрашивайте GET /pitch. "
                    + "200: готовый питч текущей версии уже есть (передайте regenerate=true, чтобы сделать новый). "
                    + "409, если генерация уже идёт.")
    @ApiResponse(responseCode = "202", description = "Генерация запущена (PENDING)")
    @ApiResponse(responseCode = "200", description = "Готовый питч текущей версии проекта, модель не вызывалась")
    public ResponseEntity<PitchResponse> start(
            @PathVariable UUID projectId,
            @Parameter(description = "Сгенерировать заново, даже если питч текущей версии готов")
            @RequestParam(defaultValue = "false") boolean regenerate) {
        PitchService.StartResult result = pitchService.start(projectId, regenerate, currentUser.get());
        return ResponseEntity.status(result.started() ? HttpStatus.ACCEPTED : HttpStatus.OK).body(result.pitch());
    }

    @GetMapping
    @Operation(operationId = "getPitch", summary = "Питч проекта и его статус; 404, если питча ещё нет")
    public PitchResponse get(@PathVariable UUID projectId) {
        return pitchService.get(projectId, currentUser.get());
    }

    @GetMapping("/file")
    @Operation(operationId = "downloadPitchFile", summary = "Скачать питч в PPTX (16:9); 409, если питч не готов",
            description = "Файл собирается из сохранённых слайдов при каждом запросе, модель не вызывается. "
                    + "Имя файла в Content-Disposition (filename* в UTF-8).")
    @ApiResponse(responseCode = "200", description = "PPTX-файл", content = @Content(mediaType = PPTX_VALUE,
            schema = @Schema(type = "string", format = "binary")))
    public ResponseEntity<byte[]> file(@PathVariable UUID projectId) {
        PitchService.PitchFile file = pitchService.file(projectId, currentUser.get());
        return ResponseEntity.ok()
                .contentType(PPTX)
                .contentLength(file.content().length)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename(file.fileName(), StandardCharsets.UTF_8)
                        .build()
                        .toString())
                .body(file.content());
    }
}
