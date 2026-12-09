package rv.admin.duty.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import rv.admin.duty.entity.AppUser;
import rv.admin.duty.entity.DutyRecord;
import rv.admin.duty.repository.AppUserRepository;
import rv.admin.duty.repository.DutyRepository;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class DutyService {

    @Autowired
    private DutyRepository dutyRepository;

    @Autowired
    private AppUserRepository userRepository;

    // Admin ID-k beolvasása a környezeti változókból
    @Value("#{'${admin.discord.ids}'.split(',')}")
    private List<String> ADMIN_DISCORD_IDS;


    public boolean isAdmin(String discordId) {
        return ADMIN_DISCORD_IDS.contains(discordId);
    }

    public Map<String, Object> getUserInfo(String id, String username) {
        boolean isAdmin = isAdmin(id);
        return Map.of(
                "discordId", id,
                "username", username,
                "isAdmin", isAdmin
        );
    }

    public List<DutyRecord> getDutiesByUserId(String discordId) {
        return dutyRepository.findByTargetDiscordUserId(discordId);
    }

    public Map<String, Object> getAdminMatrixData(String week) {
        List<AppUser> users = userRepository.findAll();

        List<DutyRecord> records = dutyRepository.findByWeek(week);

        Map<String, DutyRecord> recordsMap = records.stream()
                .collect(Collectors.toMap(DutyRecord::getTargetDiscordUserId, r -> r));

        return Map.of(
                "allUsers", users,
                "weekData", recordsMap
        );
    }

    @Transactional
    public void saveBatchDutyRecords(List<DutyRecord> records) {
        for (DutyRecord incoming : records) {
            Optional<DutyRecord> existing = dutyRepository.findByWeekAndTargetDiscordUserId(
                    incoming.getWeek(),
                    incoming.getTargetDiscordUserId()
            );

            if (existing.isPresent()) {
                DutyRecord dbRecord = existing.get();
                dbRecord.setDutyHours(incoming.getDutyHours());
                dbRecord.setReportCount(incoming.getReportCount());
                dutyRepository.save(dbRecord);
            } else {
                dutyRepository.save(incoming);
            }
        }
    }

    public AppUser addUser(AppUser user) {
        if (userRepository.existsByDiscordId(user.getDiscordId())) {
            throw new IllegalArgumentException("Ez a Discord ID már létezik!");
        }
        return userRepository.save(user);
    }

    @Transactional
    public void deleteUser(String discordId) {
        userRepository.deleteByDiscordId(discordId);
    }

    public List<AppUser> getAllAppUsers() {
        return userRepository.findAll();
    }

    public List<DutyRecord> getUserHistory(String discordId) {
        return dutyRepository.findByTargetDiscordUserId(discordId);
    }
}