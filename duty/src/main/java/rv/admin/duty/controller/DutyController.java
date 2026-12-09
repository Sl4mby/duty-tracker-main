package rv.admin.duty.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.*;
import rv.admin.duty.entity.DutyRecord;
import rv.admin.duty.service.DutyService;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class DutyController {

    @Autowired
    private DutyService dutyService;

    @GetMapping("/user")
    public ResponseEntity<?> getUser(@AuthenticationPrincipal OAuth2User principal) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        String id = principal.getAttribute("id");
        String username = principal.getAttribute("username");

        return ResponseEntity.ok(dutyService.getUserInfo(id, username));
    }

    @GetMapping("/duties")
    public List<DutyRecord> getMyDuties(@AuthenticationPrincipal OAuth2User principal) {
        if (principal == null) return List.of();

        String currentUserId = principal.getAttribute("id");
        return dutyService.getDutiesByUserId(currentUserId);
    }

    @GetMapping("/health")
    public ResponseEntity<String> healthCheck() {
        return ResponseEntity.ok("OK");
    }
}