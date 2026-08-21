import uuid

from pydantic import BaseModel


class TicketSearchResult(BaseModel):
    id: uuid.UUID
    type: str = "ticket"
    title: str
    subtitle: str
    url: str


class CustomerSearchResult(BaseModel):
    id: uuid.UUID
    type: str = "customer"
    title: str
    subtitle: str
    url: str


class AgentSearchResult(BaseModel):
    id: uuid.UUID
    type: str = "agent"
    title: str
    subtitle: str
    url: str


class SearchResponse(BaseModel):
    tickets: list[TicketSearchResult]
    customers: list[CustomerSearchResult]
    agents: list[AgentSearchResult]
