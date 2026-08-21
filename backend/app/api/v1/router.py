from fastapi import APIRouter

from app.api.v1 import activity, agents, analytics, auth, customers, notifications, search, tags, tickets

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(auth.router)
api_router.include_router(tickets.router)
api_router.include_router(customers.router)
api_router.include_router(agents.router)
api_router.include_router(notifications.router)
api_router.include_router(activity.router)
api_router.include_router(analytics.router)
api_router.include_router(search.router)
api_router.include_router(tags.router)
