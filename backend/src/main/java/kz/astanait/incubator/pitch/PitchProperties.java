package kz.astanait.incubator.pitch;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * pitch.*: генерация питча.
 *
 * @param promptVersion   имя файла промпта в resources/prompts без расширения
 * @param fallbackOnError при недоступности модели собрать питч по шаблону из полей проекта (fallback-template)
 */
@ConfigurationProperties("pitch")
public record PitchProperties(String promptVersion, boolean fallbackOnError) {

    public PitchProperties {
        promptVersion = promptVersion == null || promptVersion.isBlank() ? "pitch-v1" : promptVersion.trim();
    }
}
