package kz.astanait.incubator.review;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ExpertReviewRepository extends JpaRepository<ExpertReview, UUID> {

    Optional<ExpertReview> findByProjectId(UUID projectId);

    List<ExpertReview> findByProjectIdIn(Collection<UUID> projectIds);
}
