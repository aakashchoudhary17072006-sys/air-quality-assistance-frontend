"""
History & Favorites API Router.
Provides endpoints for persisting and managing user search history and favorite locations in SQLite.
"""

from fastapi import APIRouter, HTTPException, status, Query
from typing import Optional
from database import (
    add_search_history,
    get_search_history,
    clear_search_history,
    add_favorite_city,
    get_favorite_cities,
    remove_favorite_city,
    is_city_favorite
)
from models.database_model import (
    SearchHistoryCreate,
    SearchHistoryResponse,
    SearchHistoryItem,
    FavoriteCityCreate,
    FavoriteCitiesResponse,
    FavoriteCityItem,
    ActionStatusResponse
)

router = APIRouter(prefix="/api/history", tags=["Search History & Favorites"])


# ------------------------------------------------------------------------------
# Search History Endpoints
# ------------------------------------------------------------------------------

@router.get("/searches", response_model=SearchHistoryResponse, summary="Get Recent Search History")
async def get_searches(limit: int = Query(default=10, ge=1, le=50, description="Max items to return")):
    """
    Returns the most recent city searches stored in local SQLite database.
    """
    rows = get_search_history(limit=limit)
    items = [SearchHistoryItem(**r) for r in rows]
    return SearchHistoryResponse(count=len(items), items=items)


@router.post("/searches", response_model=ActionStatusResponse, status_code=status.HTTP_201_CREATED, summary="Log a City Search")
async def log_search(entry: SearchHistoryCreate):
    """
    Records a user city search into persistent history.
    """
    row_id = add_search_history(
        query=entry.query,
        city_name=entry.city_name,
        latitude=entry.latitude,
        longitude=entry.longitude,
        country=entry.country,
        aqi=entry.aqi,
        category=entry.category
    )
    return ActionStatusResponse(success=True, message=f"Search logged with ID {row_id}.")


@router.delete("/searches", response_model=ActionStatusResponse, summary="Clear Search History")
async def delete_searches():
    """
    Clears all saved search history.
    """
    count = clear_search_history()
    return ActionStatusResponse(success=True, message=f"Cleared {count} search history records.")


# ------------------------------------------------------------------------------
# Favorite Cities Endpoints
# ------------------------------------------------------------------------------

@router.get("/favorites", response_model=FavoriteCitiesResponse, summary="List Favorite Cities")
async def list_favorites():
    """
    Retrieves all user-saved favorite cities.
    """
    rows = get_favorite_cities()
    items = [FavoriteCityItem(**r) for r in rows]
    return FavoriteCitiesResponse(count=len(items), favorites=items)


@router.post("/favorites", response_model=FavoriteCityItem, status_code=status.HTTP_201_CREATED, summary="Save Favorite City")
async def add_favorite(fav: FavoriteCityCreate):
    """
    Saves a city to the favorites list.
    """
    res = add_favorite_city(
        city_name=fav.city_name,
        latitude=fav.latitude,
        longitude=fav.longitude,
        country=fav.country,
        notes=fav.notes
    )
    if not res:
        raise HTTPException(status_code=500, detail="Failed to save favorite city.")
    return FavoriteCityItem(**res)


@router.delete("/favorites/{identifier}", response_model=ActionStatusResponse, summary="Remove Favorite City")
async def delete_favorite(identifier: str):
    """
    Removes a city from favorites by city name or database ID.
    """
    deleted = remove_favorite_city(identifier)
    if not deleted:
        raise HTTPException(status_code=404, detail=f"Favorite '{identifier}' not found.")
    return ActionStatusResponse(success=True, message=f"Favorite '{identifier}' removed successfully.")


@router.get("/favorites/check/{city_name}", summary="Check if City is Favorite")
async def check_favorite(city_name: str):
    """
    Checks whether a specific city is marked as favorite.
    """
    is_fav = is_city_favorite(city_name)
    return {"city_name": city_name, "is_favorite": is_fav}
