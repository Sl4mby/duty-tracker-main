package rv.admin.duty.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;
import rv.admin.duty.entity.AppUser;

public interface AppUserRepository extends JpaRepository<AppUser, Long> {
    boolean existsByDiscordId(String discordId);
    @Transactional
    void deleteByDiscordId(String discordId);
}