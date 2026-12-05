package kz.astanait.incubator.pitch;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PitchRepository extends JpaRepository<Pitch, UUID> {

    Optional<Pitch> findByProjectId(UUID projectId);

    /** После перезапуска сервера незавершённые генерации уже никто не обработает. */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update Pitch p
               set p.status = :failed, p.errorMessage = :message, p.updatedAt = :now
             where p.status = :pending
            """)
    int failAll(@Param("pending") PitchStatus pending, @Param("failed") PitchStatus failed,
                @Param("message") String message, @Param("now") Instant now);
}
