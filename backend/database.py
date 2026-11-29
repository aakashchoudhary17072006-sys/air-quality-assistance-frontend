"""
Urban Air Quality Assistance - SQLite Database Manager.
Provides local persistent storage for user search history, favorite cities,
and recent environmental comparisons.
Uses Python's standard sqlite3 module without requiring third-party dependencies.
"""

import sqlite3
import os
from pathlib import Path
from typing import List, Dict, Any, Optional

DB_PATH = Path(__file__).resolve().parent / "urban_air_quality.db"


def get_connection() -> sqlite3.Connection:
    """
    Returns an open SQLite connection with Row factory enabled for dictionary access.
    """
    conn = sqlite3.connect(str(DB_PATH), timeout=10.0)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    """
    Initializes database tables if they do not exist.
    """
    with get_connection() as conn:
        cursor = conn.cursor()

        # 1. Search History Table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS search_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                query TEXT NOT NULL,
                city_name TEXT NOT NULL,
                country TEXT,
                latitude REAL NOT NULL,
                longitude REAL NOT NULL,
                aqi INTEGER,
                category TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # 2. Favorite Cities Table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS favorite_cities (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                city_name TEXT NOT NULL UNIQUE COLLATE NOCASE,
                country TEXT,
                latitude REAL NOT NULL,
                longitude REAL NOT NULL,
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # 3. Create index on search history for fast lookups
        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_search_history_created
            ON search_history (created_at DESC)
        """)

        conn.commit()


# ------------------------------------------------------------------------------
# Search History Operations
# ------------------------------------------------------------------------------

def add_search_history(
    query: str,
    city_name: str,
    latitude: float,
    longitude: float,
    country: Optional[str] = None,
    aqi: Optional[int] = None,
    category: Optional[str] = None
) -> int:
    """
    Logs a city search event into persistent history.
    """
    init_db()
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO search_history (query, city_name, country, latitude, longitude, aqi, category)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (query.strip(), city_name.strip(), country, latitude, longitude, aqi, category)
        )
        conn.commit()
        return cursor.lastrowid


def get_search_history(limit: int = 10) -> List[Dict[str, Any]]:
    """
    Retrieves the most recent search history entries.
    """
    init_db()
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT id, query, city_name, country, latitude, longitude, aqi, category, created_at
            FROM search_history
            ORDER BY id DESC
            LIMIT ?
            """,
            (max(1, min(limit, 50)),)
        )
        rows = cursor.fetchall()
        return [dict(row) for row in rows]


def clear_search_history() -> int:
    """
    Clears all search history records. Returns number of rows deleted.
    """
    init_db()
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM search_history")
        deleted_count = cursor.rowcount
        conn.commit()
        return deleted_count


# ------------------------------------------------------------------------------
# Favorite Cities Operations
# ------------------------------------------------------------------------------

def add_favorite_city(
    city_name: str,
    latitude: float,
    longitude: float,
    country: Optional[str] = None,
    notes: Optional[str] = None
) -> Dict[str, Any]:
    """
    Adds a city to user favorites. If already favorited, updates coordinates.
    """
    init_db()
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO favorite_cities (city_name, country, latitude, longitude, notes)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(city_name) DO UPDATE SET
                country = excluded.country,
                latitude = excluded.latitude,
                longitude = excluded.longitude,
                notes = COALESCE(excluded.notes, favorite_cities.notes)
            """,
            (city_name.strip(), country, latitude, longitude, notes)
        )
        conn.commit()
        cursor.execute(
            "SELECT id, city_name, country, latitude, longitude, notes, created_at FROM favorite_cities WHERE city_name = ? COLLATE NOCASE",
            (city_name.strip(),)
        )
        row = cursor.fetchone()
        return dict(row) if row else {}


def get_favorite_cities() -> List[Dict[str, Any]]:
    """
    Retrieves all saved favorite cities.
    """
    init_db()
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT id, city_name, country, latitude, longitude, notes, created_at
            FROM favorite_cities
            ORDER BY city_name ASC
            """
        )
        rows = cursor.fetchall()
        return [dict(row) for row in rows]


def remove_favorite_city(city_name_or_id: str) -> bool:
    """
    Removes a city from favorites by city name or integer ID.
    """
    init_db()
    with get_connection() as conn:
        cursor = conn.cursor()
        if city_name_or_id.isdigit():
            cursor.execute("DELETE FROM favorite_cities WHERE id = ?", (int(city_name_or_id),))
        else:
            cursor.execute("DELETE FROM favorite_cities WHERE city_name = ? COLLATE NOCASE", (city_name_or_id.strip(),))
        deleted = cursor.rowcount > 0
        conn.commit()
        return deleted


def is_city_favorite(city_name: str) -> bool:
    """
    Checks if a city name is currently in the user's favorites list.
    """
    init_db()
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT 1 FROM favorite_cities WHERE city_name = ? COLLATE NOCASE LIMIT 1",
            (city_name.strip(),)
        )
        return cursor.fetchone() is not None


# Ensure database initializes when module is loaded
init_db()
