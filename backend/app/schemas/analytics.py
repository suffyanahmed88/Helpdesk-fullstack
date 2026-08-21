from pydantic import BaseModel


class AnalyticsSummary(BaseModel):
    total_tickets: int
    open_tickets: int
    pending_tickets: int
    resolved_tickets: int
    overdue_tickets: int
    avg_response_time_hours: float | None
    avg_resolution_time_hours: float | None


class TimeSeriesPoint(BaseModel):
    date: str
    count: int


class StatusCount(BaseModel):
    status: str
    count: int


class PriorityCount(BaseModel):
    priority: str
    count: int


class AgentWorkload(BaseModel):
    agent_id: str
    agent_name: str
    open_tickets: int
    total_tickets: int


class AnalyticsResponse(BaseModel):
    summary: AnalyticsSummary
    tickets_over_time: list[TimeSeriesPoint]
    tickets_by_status: list[StatusCount]
    tickets_by_priority: list[PriorityCount]
    agent_workload: list[AgentWorkload]
