"""Seed the database with realistic demo data for the Helpdesk SaaS MVP."""
import random
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.core.database import Base, SessionLocal, engine
from app.core.security import hash_password
from app.models.activity_log import ActivityLog
from app.models.enums import (
    ActivityAction,
    NotificationType,
    TicketCategory,
    TicketPriority,
    TicketStatus,
    UserRole,
)
from app.models.notification import Notification
from app.models.tag import Tag
from app.models.ticket import Ticket
from app.models.ticket_message import TicketMessage
from app.models.user import Customer, User
from app.services.ticket_service import compute_sla_deadline

random.seed(42)


def days_ago(n: int) -> datetime:
    return datetime.now(timezone.utc) - timedelta(days=n, hours=random.randint(0, 12))


def run() -> None:
    Base.metadata.create_all(bind=engine)
    db: Session = SessionLocal()

    try:
        print("Clearing existing data...")
        for model in [ActivityLog, Notification, TicketMessage, Ticket, Tag, Customer, User]:
            db.query(model).delete()
        db.commit()

        print("Creating admin...")
        admin = User(
            email="admin@helpdesk.io",
            hashed_password=hash_password("Password123!"),
            full_name="Avery Chen",
            role=UserRole.ADMIN,
            is_active=True,
        )
        db.add(admin)

        print("Creating agents...")
        agent_names = ["Jordan Blake", "Priya Nair", "Marcus Webb"]
        agents = []
        for i, name in enumerate(agent_names):
            agent = User(
                email=f"agent{i+1}@helpdesk.io",
                hashed_password=hash_password("Password123!"),
                full_name=name,
                role=UserRole.AGENT,
                is_active=True,
            )
            db.add(agent)
            agents.append(agent)
        db.flush()

        print("Creating customers...")
        customer_data = [
            ("Elena Ruiz", "elena@brightpath.io", "BrightPath Analytics"),
            ("Sam Okafor", "sam@nimbuscloud.com", "Nimbus Cloud"),
            ("Wei Zhang", "wei@forgeworks.dev", "Forgeworks"),
            ("Nadia Hassan", "nadia@lumenretail.com", "Lumen Retail"),
            ("Tom Fischer", "tom@haloenergy.co", "Halo Energy"),
        ]
        customers = []
        for name, email, company in customer_data:
            user = User(
                email=email,
                hashed_password=hash_password("Password123!"),
                full_name=name,
                role=UserRole.CUSTOMER,
                is_active=True,
            )
            db.add(user)
            db.flush()
            customer = Customer(user_id=user.id, company=company)
            db.add(customer)
            customers.append(customer)
        db.flush()

        print("Creating tags...")
        tag_defs = [
            ("bug", "#ef4444"),
            ("feature-request", "#6366f1"),
            ("billing-dispute", "#f59e0b"),
            ("vip", "#8b5cf6"),
            ("onboarding", "#10b981"),
            ("integration", "#0ea5e9"),
        ]
        tags = []
        for name, color in tag_defs:
            tag = Tag(name=name, color=color)
            db.add(tag)
            tags.append(tag)
        db.flush()

        print("Creating tickets...")
        ticket_templates = [
            ("Unable to export invoices to CSV", "When I click export on the billing page nothing downloads.", TicketCategory.BILLING, TicketPriority.HIGH, ["bug", "billing-dispute"]),
            ("Feature request: dark mode for reports", "Would love a dark theme option for the analytics dashboard.", TicketCategory.GENERAL, TicketPriority.LOW, ["feature-request"]),
            ("API returning 500 on webhook endpoint", "Our integration started failing this morning with 500 errors.", TicketCategory.TECHNICAL, TicketPriority.URGENT, ["bug", "integration"]),
            ("Double charged this month", "I was billed twice for my subscription on the 3rd.", TicketCategory.BILLING, TicketPriority.URGENT, ["billing-dispute", "vip"]),
            ("Cannot reset password", "The reset link in the email expires immediately.", TicketCategory.ACCOUNT, TicketPriority.HIGH, ["bug"]),
            ("Onboarding checklist stuck at step 3", "The setup wizard won't let me proceed past connecting Slack.", TicketCategory.GENERAL, TicketPriority.MEDIUM, ["onboarding"]),
            ("Need help configuring SSO", "Trying to set up SAML SSO for our workspace, docs are unclear.", TicketCategory.TECHNICAL, TicketPriority.MEDIUM, ["integration", "vip"]),
            ("Question about enterprise pricing", "What's included in the enterprise tier vs pro?", TicketCategory.BILLING, TicketPriority.LOW, []),
            ("Dashboard loads very slowly", "Pages take 10+ seconds to load during business hours.", TicketCategory.TECHNICAL, TicketPriority.HIGH, ["bug"]),
            ("How do I add team members?", "Can't find where to invite new teammates.", TicketCategory.ACCOUNT, TicketPriority.LOW, ["onboarding"]),
            ("Refund request for unused seats", "We downsized and want a refund for unused licenses.", TicketCategory.BILLING, TicketPriority.MEDIUM, ["billing-dispute"]),
            ("Zapier integration disconnects randomly", "Our Zapier connection drops every few days.", TicketCategory.TECHNICAL, TicketPriority.MEDIUM, ["bug", "integration"]),
            ("Export to PDF missing charts", "Charts don't render when exporting weekly reports to PDF.", TicketCategory.TECHNICAL, TicketPriority.MEDIUM, ["bug"]),
            ("Custom domain not verifying", "DNS records added but still shows unverified after 48 hours.", TicketCategory.TECHNICAL, TicketPriority.HIGH, ["bug", "vip"]),
            ("Request for annual invoice", "Need a formatted annual invoice for our accounting team.", TicketCategory.BILLING, TicketPriority.LOW, []),
            ("Mobile app crashes on login", "The iOS app crashes immediately after entering credentials.", TicketCategory.TECHNICAL, TicketPriority.URGENT, ["bug"]),
            ("How to bulk import contacts", "Looking for a CSV import option for our contact list.", TicketCategory.GENERAL, TicketPriority.LOW, ["feature-request"]),
            ("Two-factor authentication not sending codes", "SMS codes for 2FA never arrive.", TicketCategory.ACCOUNT, TicketPriority.HIGH, ["bug"]),
        ]

        statuses_cycle = [
            TicketStatus.OPEN, TicketStatus.IN_PROGRESS, TicketStatus.WAITING_CUSTOMER,
            TicketStatus.RESOLVED, TicketStatus.CLOSED,
        ]

        reply_snippets = [
            "Thanks for reaching out — looking into this now.",
            "Could you share a screenshot or the exact error message?",
            "I've escalated this to engineering, will update you shortly.",
            "This should be fixed now — can you confirm on your end?",
            "Appreciate your patience while we investigate.",
        ]
        customer_reply_snippets = [
            "Thanks, still seeing the same issue though.",
            "That worked, appreciate the quick fix!",
            "Here's a screenshot of the error.",
            "Any update on this?",
            "This is blocking our team, could you prioritize it?",
        ]
        note_snippets = [
            "Confirmed reproducible in staging, filed BUG-2291.",
            "Customer is on the enterprise plan, handle with priority.",
            "Waiting on engineering confirmation before replying.",
            "Related to the incident from last week, see internal wiki.",
        ]

        created_count = 0
        for idx, (subject, desc, category, priority, tag_names) in enumerate(ticket_templates):
            customer = customers[idx % len(customers)]
            status = statuses_cycle[idx % len(statuses_cycle)]
            created_at = days_ago(random.randint(1, 25))
            agent = agents[idx % len(agents)] if status != TicketStatus.OPEN or random.random() > 0.3 else None

            ticket = Ticket(
                subject=subject,
                description=desc,
                customer_id=customer.id,
                assigned_agent_id=agent.id if agent else None,
                status=status,
                priority=priority,
                category=category,
                sla_deadline=compute_sla_deadline(priority, created_at),
                created_at=created_at,
                updated_at=created_at,
            )
            if tag_names:
                ticket.tags = [t for t in tags if t.name in tag_names]

            if status in (TicketStatus.RESOLVED, TicketStatus.CLOSED):
                ticket.first_response_at = created_at + timedelta(hours=random.uniform(0.5, 6))
                ticket.resolved_at = created_at + timedelta(hours=random.uniform(8, 40))
            elif status != TicketStatus.OPEN:
                ticket.first_response_at = created_at + timedelta(hours=random.uniform(0.5, 6))

            db.add(ticket)
            db.flush()

            db.add(ActivityLog(ticket_id=ticket.id, actor_id=customer.user_id, action=ActivityAction.TICKET_CREATED, created_at=created_at))

            if agent:
                db.add(ActivityLog(
                    ticket_id=ticket.id, actor_id=admin.id, action=ActivityAction.ASSIGNED,
                    meta={"agent_id": str(agent.id), "agent_name": agent.full_name}, created_at=created_at + timedelta(minutes=15),
                ))
                db.add(Notification(
                    user_id=agent.id, type=NotificationType.TICKET_ASSIGNED, title="Ticket assigned to you",
                    message=f'You have been assigned to "{subject}".', ticket_id=ticket.id,
                    is_read=random.random() > 0.4, created_at=created_at + timedelta(minutes=15),
                ))

            # conversation
            msg_time = created_at + timedelta(hours=1)
            if agent and status != TicketStatus.OPEN:
                db.add(TicketMessage(
                    ticket_id=ticket.id, author_id=agent.id, body=random.choice(reply_snippets),
                    is_internal=False, created_at=msg_time,
                ))
                db.add(ActivityLog(ticket_id=ticket.id, actor_id=agent.id, action=ActivityAction.REPLY_ADDED, created_at=msg_time))
                msg_time += timedelta(hours=2)

                if random.random() > 0.4:
                    db.add(TicketMessage(
                        ticket_id=ticket.id, author_id=customer.user_id, body=random.choice(customer_reply_snippets),
                        is_internal=False, created_at=msg_time,
                    ))
                    db.add(ActivityLog(ticket_id=ticket.id, actor_id=customer.user_id, action=ActivityAction.REPLY_ADDED, created_at=msg_time))
                    msg_time += timedelta(hours=1)

                if random.random() > 0.5:
                    db.add(TicketMessage(
                        ticket_id=ticket.id, author_id=agent.id, body=random.choice(note_snippets),
                        is_internal=True, created_at=msg_time,
                    ))
                    db.add(ActivityLog(ticket_id=ticket.id, actor_id=agent.id, action=ActivityAction.NOTE_ADDED, created_at=msg_time))

            if status in (TicketStatus.RESOLVED, TicketStatus.CLOSED):
                db.add(ActivityLog(
                    ticket_id=ticket.id, actor_id=agent.id if agent else admin.id,
                    action=ActivityAction.STATUS_CHANGED, meta={"from": "IN_PROGRESS", "to": status.value},
                    created_at=ticket.resolved_at,
                ))
                db.add(Notification(
                    user_id=customer.user_id, type=NotificationType.STATUS_CHANGE, title="Ticket status updated",
                    message=f'Your ticket "{subject}" is now {status.value.replace("_", " ").title()}.',
                    ticket_id=ticket.id, is_read=random.random() > 0.5, created_at=ticket.resolved_at,
                ))

            created_count += 1

        # a couple of clearly overdue open tickets for demo effect
        overdue_created = datetime.now(timezone.utc) - timedelta(hours=60)
        overdue_ticket = Ticket(
            subject="Payment gateway integration completely down",
            description="Our checkout has been failing for all customers since this morning.",
            customer_id=customers[0].id,
            assigned_agent_id=agents[0].id,
            status=TicketStatus.IN_PROGRESS,
            priority=TicketPriority.URGENT,
            category=TicketCategory.TECHNICAL,
            sla_deadline=compute_sla_deadline(TicketPriority.URGENT, overdue_created),
            created_at=overdue_created,
            updated_at=overdue_created,
        )
        overdue_ticket.tags = [t for t in tags if t.name in ("bug", "vip")]
        db.add(overdue_ticket)
        db.flush()
        db.add(ActivityLog(ticket_id=overdue_ticket.id, actor_id=customers[0].user_id, action=ActivityAction.TICKET_CREATED, created_at=overdue_created))
        created_count += 1

        db.commit()
        print(f"Seed complete: 1 admin, {len(agents)} agents, {len(customers)} customers, {created_count} tickets.")
        print("\nLogin credentials (all use password: Password123!)")
        print("  Admin:    admin@helpdesk.io")
        print("  Agent:    agent1@helpdesk.io / agent2@helpdesk.io / agent3@helpdesk.io")
        print("  Customer: elena@brightpath.io / sam@nimbuscloud.com / wei@forgeworks.dev / nadia@lumenretail.com / tom@haloenergy.co")
    finally:
        db.close()


if __name__ == "__main__":
    run()
