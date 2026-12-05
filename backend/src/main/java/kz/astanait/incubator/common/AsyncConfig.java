package kz.astanait.incubator.common;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

/**
 * Отдельный пул для долгих вызовов модели (экспертиза, питч): 4 потока и очередь на 100 задач.
 * При переполнении задача отклоняется, а оценка сразу помечается FAILED (см. EvaluationDispatcher).
 */
@Configuration
@EnableAsync
public class AsyncConfig {

    public static final String LLM_EXECUTOR = "llmExecutor";

    @Bean(name = LLM_EXECUTOR)
    public ThreadPoolTaskExecutor llmExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(4);
        executor.setMaxPoolSize(4);
        executor.setQueueCapacity(100);
        executor.setThreadNamePrefix("llm-");
        executor.setWaitForTasksToCompleteOnShutdown(true);
        executor.setAwaitTerminationSeconds(30);
        return executor;
    }
}
