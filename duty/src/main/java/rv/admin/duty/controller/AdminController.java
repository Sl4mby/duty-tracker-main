package rv.admin.duty.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.*;
import rv.admin.duty.entity.AppUser;
import rv.admin.duty.entity.DutyRecord;
import rv.admin.duty.service.DutyService;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    @Autowired
    private DutyService dutyService;

    private void checkAdminAccess(OAuth2User principal) {
        if (principal == null || !dutyService.isAdmin(principal.getAttribute("id"))) {
            throw new org.springframework.security.access.AccessDeniedException("Admin jogosultság szükséges!");
        }
    }

    @GetMapping("/users")
    public List<AppUser> getAllUsers(@AuthenticationPrincipal OAuth2User principal) {
        checkAdminAccess(principal);
        return dutyService.getAllAppUsers();
    }

    @PostMapping("/users")
    public ResponseEntity<?> addUser(@RequestBody AppUser user, @AuthenticationPrincipal OAuth2User principal) {
        checkAdminAccess(principal);
        try {
            return ResponseEntity.ok(dutyService.addUser(user));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @DeleteMapping("/users/{discordId}")
    public ResponseEntity<?> deleteUser(@PathVariable String discordId, @AuthenticationPrincipal OAuth2User principal) {
        checkAdminAccess(principal);
        dutyService.deleteUser(discordId);
        return ResponseEntity.ok("Felhasználó törölve.");
    }

    @GetMapping("/week-data")
    public Map<String, Object> getWeekData(@RequestParam String week, @AuthenticationPrincipal OAuth2User principal) {
        checkAdminAccess(principal);
        return dutyService.getAdminMatrixData(week);
    }

    @PostMapping("/save-batch")
    public ResponseEntity<?> saveBatch(@RequestBody List<DutyRecord> records, @AuthenticationPrincipal OAuth2User principal) {
        checkAdminAccess(principal);
        dutyService.saveBatchDutyRecords(records);
        return ResponseEntity.ok("Sikeres mentés!");
    }

    @GetMapping("/user-history")
    public List<DutyRecord> getUserHistory(@RequestParam String discordId, @AuthenticationPrincipal OAuth2User principal) {
        checkAdminAccess(principal);
        return dutyService.getUserHistory(discordId);
    }
}