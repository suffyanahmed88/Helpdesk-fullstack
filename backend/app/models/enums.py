import enum


class UserRole(str, enum.Enum):
    ADMIN = "ADMIN"
    AGENT = "AGENT"
    CUSTOMER = "CUSTOMER"


class TicketStatus(str, enum.Enum):
    OPEN = "OPEN"
    IN_PROGRESS = "IN_PROGRESS"
    WAITING_CUSTOMER = "WAITING_CUSTOMER"
    RESOLVED = "RESOLVED"
    CLOSED = "CLOSED"


class TicketPriority(str, enum.Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    URGENT = "URGENT"


class TicketCategory(str, enum.Enum):
    BILLING = "BILLING"
    TECHNICAL = "TECHNICAL"
    ACCOUNT = "ACCOUNT"
    GENERAL = "GENERAL"
    OTHER = "OTHER"


class NotificationType(str, enum.Enum):
    TICKET_ASSIGNED = "TICKET_ASSIGNED"
    CUSTOMER_REPLY = "CUSTOMER_REPLY"
    AGENT_REPLY = "AGENT_REPLY"
    STATUS_CHANGE = "STATUS_CHANGE"
    SLA_OVERDUE = "SLA_OVERDUE"


class ActivityAction(str, enum.Enum):
    TICKET_CREATED = "TICKET_CREATED"
    ASSIGNED = "ASSIGNED"
    STATUS_CHANGED = "STATUS_CHANGED"
    PRIORITY_CHANGED = "PRIORITY_CHANGED"
    REPLY_ADDED = "REPLY_ADDED"
    NOTE_ADDED = "NOTE_ADDED"
    TAG_ADDED = "TAG_ADDED"
    TAG_REMOVED = "TAG_REMOVED"
    RESOLVED = "RESOLVED"


SLA_HOURS: dict[str, int] = {
    TicketPriority.LOW.value: 48,
    TicketPriority.MEDIUM.value: 24,
    TicketPriority.HIGH.value: 8,
    TicketPriority.URGENT.value: 2,
}
