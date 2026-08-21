from collections import defaultdict
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.models.enums import TicketPriority, TicketStatus
from app.repositories.ticket_repo import TicketRepository
from app.repositories.user_repo import UserRepository
from app.schemas.analytics import (
    AgentWorkload,
    AnalyticsResponse,
    AnalyticsSummary,
    PriorityCount,
    StatusCount,
    TimeSeriesPoint,
)


class AnalyticsService:
    def __init__(self, db: Session):
        self.db = db
        self.tickets = TicketRepository(db)
        self.users = UserRepository(db)

    def get_analytics(self, days: int = 30) -> AnalyticsResponse:
        since = datetime.now(timezone.utc) - timedelta(days=days)
        all_tickets = self.tickets.all_for_analytics()
        now = datetime.now(timezone.utc)

        open_statuses = {TicketStatus.OPEN, TicketStatus.IN_PROGRESS}
        pending_statuses = {TicketStatus.WAITING_CUSTOMER}
        resolved_statuses = {TicketStatus.RESOLVED, TicketStatus.CLOSED}

        total = len(all_tickets)
        open_count = sum(1 for t in all_tickets if t.status in open_statuses)
        pending_count = sum(1 for t in all_tickets if t.status in pending_statuses)
        resolved_count = sum(1 for t in all_tickets if t.status in resolved_statuses)
        overdue_count = sum(
            1 for t in all_tickets if t.status not in resolved_statuses and t.sla_deadline < now
        )

        response_times = [
            (t.first_response_at - t.created_at).total_seconds() / 3600
            for t in all_tickets
            if t.first_response_at is not None
        ]
        resolution_times = [
            (t.resolved_at - t.created_at).total_seconds() / 3600 for t in all_tickets if t.resolved_at is not None
        ]
        avg_response = round(sum(response_times) / len(response_times), 1) if response_times else None
        avg_resolution = round(sum(resolution_times) / len(resolution_times), 1) if resolution_times else None

        summary = AnalyticsSummary(
            total_tickets=total,
            open_tickets=open_count,
            pending_tickets=pending_count,
            resolved_tickets=resolved_count,
            overdue_tickets=overdue_count,
            avg_response_time_hours=avg_response,
            avg_resolution_time_hours=avg_resolution,
        )

        by_day: dict[str, int] = defaultdict(int)
        for t in all_tickets:
            if t.created_at >= since:
                by_day[t.created_at.strftime("%Y-%m-%d")] += 1
        tickets_over_time = []
        for i in range(days, -1, -1):
            day = (now - timedelta(days=i)).strftime("%Y-%m-%d")
            tickets_over_time.append(TimeSeriesPoint(date=day, count=by_day.get(day, 0)))

        status_counts: dict[str, int] = defaultdict(int)
        for t in all_tickets:
            status_counts[t.status.value] += 1
        tickets_by_status = [StatusCount(status=s.value, count=status_counts.get(s.value, 0)) for s in TicketStatus]

        priority_counts: dict[str, int] = defaultdict(int)
        for t in all_tickets:
            priority_counts[t.priority.value] += 1
        tickets_by_priority = [
            PriorityCount(priority=p.value, count=priority_counts.get(p.value, 0)) for p in TicketPriority
        ]

        agents = self.users.list_agents()
        agent_workload = []
        for agent in agents:
            agent_tickets = [t for t in all_tickets if t.assigned_agent_id == agent.id]
            open_for_agent = sum(1 for t in agent_tickets if t.status not in resolved_statuses)
            agent_workload.append(
                AgentWorkload(
                    agent_id=str(agent.id),
                    agent_name=agent.full_name,
                    open_tickets=open_for_agent,
                    total_tickets=len(agent_tickets),
                )
            )

        return AnalyticsResponse(
            summary=summary,
            tickets_over_time=tickets_over_time,
            tickets_by_status=tickets_by_status,
            tickets_by_priority=tickets_by_priority,
            agent_workload=agent_workload,
        )
