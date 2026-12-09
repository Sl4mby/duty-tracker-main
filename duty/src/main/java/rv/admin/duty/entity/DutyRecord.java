package rv.admin.duty.entity;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Data
@Table(uniqueConstraints = { @UniqueConstraint(columnNames = { "week", "targetDiscordUserId" }) })
public class DutyRecord {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String targetDiscordUserId;
    private String week;

    private String dutyHours;
    private String reportCount;
}