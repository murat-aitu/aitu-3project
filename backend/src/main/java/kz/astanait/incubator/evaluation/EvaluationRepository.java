package kz.astanait.incubator.evaluation;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EvaluationRepository extends JpaRepository<Evaluation, UUID> {

    List<Evaluation> findByProjectIdOrderByCreatedAtDesc(UUID projectId);

    boolean existsByProjectIdAndStatus(UUID projectId, EvaluationStatus status);

    /** Последняя демо-оценка проекта: источник запасного результата. */
    Optional<Evaluation> findFirstByProjectIdAndSeedTrueAndStatusOrderByCreatedAtDesc(UUID projectId,
                                                                                       EvaluationStatus status);

    /** После перезапуска сервера незавершённые оценки уже никто не обработает. */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update Evaluation e
               set e.status = :failed, e.errorMessage = :message, e.completedAt = :now
             where e.status = :pending
            """)
    int failAll(@Param("pending") EvaluationStatus pending, @Param("failed") EvaluationStatus failed,
                @Param("message") String message, @Param("now") Instant now);
}
