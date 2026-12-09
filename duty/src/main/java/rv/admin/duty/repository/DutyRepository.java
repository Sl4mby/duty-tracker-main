package rv.admin.duty.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import rv.admin.duty.entity.DutyRecord;
import java.util.List;
import java.util.Optional;

public interface DutyRepository extends JpaRepository<DutyRecord, Long> {
    List<DutyRecord> findByTargetDiscordUserId(String targetDiscordUserId);

    List<DutyRecord> findByWeek(String week);

    Optional<DutyRecord> findByWeekAndTargetDiscordUserId(String week, String targetDiscordUserId);
}