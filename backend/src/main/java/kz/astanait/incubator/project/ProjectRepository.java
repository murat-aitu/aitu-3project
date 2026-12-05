package kz.astanait.incubator.project;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProjectRepository extends JpaRepository<Project, UUID> {

    @EntityGraph(attributePaths = "team")
    List<Project> findByOwnerIdOrderByUpdatedAtDesc(UUID ownerId);

    /** Последний балл ИИ пишется отдельным UPDATE, не трогая остальные поля и номер версии. */
    @Modifying(flushAutomatically = true)
    @Query("update Project p set p.latestScore = :score where p.id = :id")
    int updateLatestScore(@Param("id") UUID id, @Param("score") int score);

    /** Блокировка строки проекта: сериализует запуск оценок и питчей по одному проекту. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Project p where p.id = :id")
    Optional<Project> findByIdForUpdate(@Param("id") UUID id);

    @EntityGraph(attributePaths = "team")
    @Query("""
            select p from Project p
            where (:direction is null or p.direction = :direction)
              and (:stage is null or p.stage = :stage)
            order by p.updatedAt desc
            """)
    List<Project> findForShowcase(@Param("direction") Direction direction, @Param("stage") Stage stage);

    /** Очередь ментора: есть хотя бы одна готовая ИИ-оценка и нет экспертного заключения; дольше ждущие первыми. */
    @EntityGraph(attributePaths = "team")
    @Query("""
            select p from Project p
            where exists (select 1 from Evaluation e
                          where e.projectId = p.id
                            and e.status = kz.astanait.incubator.evaluation.EvaluationStatus.DONE)
              and not exists (select 1 from ExpertReview r where r.projectId = p.id)
            order by p.updatedAt asc
            """)
    List<Project> findMentorQueue();
}
