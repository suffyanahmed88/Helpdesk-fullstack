from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.enums import UserRole
from app.models.user import Customer, User
from app.repositories.ticket_repo import TicketRepository
from app.schemas.search import AgentSearchResult, CustomerSearchResult, SearchResponse, TicketSearchResult


class SearchService:
    def __init__(self, db: Session):
        self.db = db
        self.tickets = TicketRepository(db)

    def search(self, query_text: str, user: User) -> SearchResponse:
        if not query_text or len(query_text.strip()) < 1:
            return SearchResponse(tickets=[], customers=[], agents=[])

        tickets: list[TicketSearchResult] = []
        for t in self.tickets.search_text(query_text, limit=6):
            if user.role == UserRole.CUSTOMER and t.customer.user_id != user.id:
                continue
            tickets.append(
                TicketSearchResult(id=t.id, title=t.subject, subtitle=f"{t.status.value} · {t.priority.value}", url=f"/tickets/{t.id}")
            )

        customers: list[CustomerSearchResult] = []
        agents: list[AgentSearchResult] = []

        if user.role in (UserRole.ADMIN, UserRole.AGENT):
            like = f"%{query_text}%"
            customer_rows = self.db.execute(
                select(Customer)
                .join(User, Customer.user_id == User.id)
                .where((User.full_name.ilike(like)) | (User.email.ilike(like)))
                .limit(6)
            ).scalars()
            for c in customer_rows:
                customers.append(
                    CustomerSearchResult(id=c.id, title=c.user.full_name, subtitle=c.user.email, url=f"/customers/{c.id}")
                )

            agent_rows = self.db.execute(
                select(User)
                .where(User.role == UserRole.AGENT, (User.full_name.ilike(like)) | (User.email.ilike(like)))
                .limit(6)
            ).scalars()
            for a in agent_rows:
                agents.append(AgentSearchResult(id=a.id, title=a.full_name, subtitle=a.email, url="/agents"))

        return SearchResponse(tickets=tickets, customers=customers, agents=agents)
