"""
Family Travel Safety Advisor Service.
Computes environmental travel advisories based on real destination telemetry,
trip parameters, and family demographic risk profiles.
"""

import asyncio
from datetime import datetime, timezone
from typing import Optional, List, Dict, Any
from fastapi import HTTPException
from models.travel_model import (
    TravelAdvisorRequest,
    TravelSafetyReportResponse,
    AgeGroupGuidance,
    OutdoorActivityPlan
)
from services.geocoding_service import GeocodingService
from services.aqi_service import AQIService
from services.weather_service import WeatherService


class TravelService:
    """
    Coordinates multi-source environmental intelligence to build family travel safety reports.
    """

    @classmethod
    async def generate_report(cls, req: TravelAdvisorRequest) -> TravelSafetyReportResponse:
        """
        Generates an evidence-grounded travel safety report for the requested destination.
        """
        # 1. Resolve destination coordinates
        dest_lat = req.latitude
        dest_lon = req.longitude
        dest_country = None
        dest_city_name = (req.destination_city or req.destination or req.city or "Paris").strip()

        if req.family_members:
            lower_m = [m.lower() for m in req.family_members]
            req.has_children = any("child" in m or "infant" in m for m in lower_m)
            req.has_adults = any("adult" in m for m in lower_m)
            req.has_seniors = any("senior" in m or "elder" in m for m in lower_m)

        if dest_lat is None or dest_lon is None:
            search_res = await GeocodingService.search_city(dest_city_name, count=1)
            if not search_res.results:
                raise HTTPException(status_code=404, detail=f"Destination '{dest_city_name}' could not be resolved.")
            top_loc = search_res.results[0]
            dest_lat = top_loc.latitude
            dest_lon = top_loc.longitude
            dest_country = top_loc.country
            dest_city_name = top_loc.name

        # 2. Concurrently fetch destination live AQI and live Weather
        aqi_task = AQIService.get_aqi_by_coordinates(dest_lat, dest_lon, city=dest_city_name)
        weather_task = WeatherService.get_weather_by_coordinates(dest_lat, dest_lon, city=dest_city_name)

        # 3. If origin city provided, concurrently query origin AQI
        origin_task = None
        if req.origin_city and req.origin_city.strip():
            if req.origin_latitude and req.origin_longitude:
                origin_task = AQIService.get_aqi_by_coordinates(req.origin_latitude, req.origin_longitude, city=req.origin_city)
            else:
                async def fetch_origin():
                    s = await GeocodingService.search_city(req.origin_city, count=1)
                    if s.results:
                        return await AQIService.get_aqi_by_coordinates(s.results[0].latitude, s.results[0].longitude, city=s.results[0].name)
                    return None
                origin_task = fetch_origin()

        tasks = [aqi_task, weather_task]
        if origin_task:
            tasks.append(origin_task)

        results = await asyncio.gather(*tasks, return_exceptions=True)

        aqi_res = results[0] if not isinstance(results[0], Exception) else None
        weather_res = results[1] if not isinstance(results[1], Exception) else None
        origin_res = results[2] if origin_task and len(results) > 2 and not isinstance(results[2], Exception) else None

        if not aqi_res:
            raise HTTPException(status_code=502, detail="Failed to fetch real-time air quality for destination.")

        aqi = aqi_res.aqi
        pm25 = aqi_res.pm25
        pm10 = aqi_res.pm10
        cat_name = aqi_res.category
        badge_cls = aqi_res.badge_class

        # 4. Synthesize age-group advice
        advice_list: List[AgeGroupGuidance] = []

        # Children advice
        if req.has_children:
            if aqi <= 50:
                child_risk = "Low"
                child_summary = "Ideal air conditions for pediatric lung health and active exploration."
                child_points = [
                    "Full outdoor play, sports, and playground visits are completely safe.",
                    "Ensure routine hydration during summer travel.",
                    "No environmental masks needed."
                ]
            elif aqi <= 100:
                child_risk = "Low to Moderate"
                child_summary = "Air quality is generally acceptable for healthy children."
                child_points = [
                    "Normal outdoor playground play is safe.",
                    "Children with known allergies or mild asthma should have their rescue inhaler on hand.",
                    "Take occasional water breaks during prolonged afternoon runs."
                ]
            elif aqi <= 200:
                child_risk = "Moderate / Elevated"
                child_summary = "Developing lungs breathe up to 50% more air per kg of body weight than adults, increasing particulate deposition."
                child_points = [
                    "Limit heavy outdoor running, soccer, or cycling to less than 1 hour.",
                    "Shift active play to indoor play arenas, museums, or conditioned spaces during peak traffic hours (4 PM - 7 PM).",
                    "Keep windows closed in hotel/accommodation; ask for rooms with AC filtration."
                ]
            else:
                child_risk = "Critical / High"
                child_summary = "Dangerous particulate smog. High risk of pediatric acute bronchitis and asthma exacerbation."
                child_points = [
                    "Avoid all outdoor playgrounds, sports, and open-air walking tours.",
                    "If transit outdoors is necessary, children should wear well-fitted pediatric particulate-filtering masks (KF94 / KN95).",
                    "Remain inside climate-controlled facilities with active HEPA air purification."
                ]
            advice_list.append(AgeGroupGuidance(
                group_name="Children (0-17 Years)",
                risk_level=child_risk,
                vulnerability_summary=child_summary,
                actionable_precautions=child_points
            ))

        # Adults advice
        if req.has_adults:
            if aqi <= 50:
                adult_risk = "Low"
                adult_summary = "Excellent air quality for all outdoor sightseeing and athletic activities."
                adult_points = [
                    "Ideal conditions for distance running, hiking, and all-day walking excursions.",
                    "No environmental restrictions."
                ]
            elif aqi <= 100:
                adult_risk = "Low"
                adult_summary = "Air quality is safe for standard adult tourism and exercise."
                adult_points = [
                    "Outdoor sightseeing, bicycle rentals, and dining are fully enjoyable.",
                    "Unusually sensitive adults may experience mild throat dryness after intense marathons."
                ]
            elif aqi <= 200:
                adult_risk = "Moderate"
                adult_summary = "Moderate air pollution increases respiratory airway resistance during strenuous cardio."
                adult_points = [
                    "Reduce high-intensity outdoor jogging; replace with brisk walking or indoor gym workouts.",
                    "Avoid busy traffic corridors during rush hour commutes.",
                    "Pregnant travelers should take extra rest breaks and avoid prolonged exposure along expressways."
                ]
            else:
                adult_risk = "High"
                adult_summary = "Significant atmospheric toxicity with elevated PM2.5 fine particle concentration."
                adult_points = [
                    "Do not perform outdoor aerobic exercises.",
                    "Wear a certified N95 / FFP2 respirator mask when walking outside in urban zones.",
                    "Stay inside well-ventilated or HEPA-filtered hotel spaces."
                ]
            advice_list.append(AgeGroupGuidance(
                group_name="Adults (18-64 Years)",
                risk_level=adult_risk,
                vulnerability_summary=adult_summary,
                actionable_precautions=adult_points
            ))

        # Seniors advice
        if req.has_seniors:
            if aqi <= 50:
                senior_risk = "Low"
                senior_summary = "Gentle atmospheric conditions with minimal particulate stress on cardiovascular systems."
                senior_points = [
                    "Great weather for botanical garden strolls, monument walks, and outdoor dining.",
                    "Maintain comfortable walking shoes and stay hydrated."
                ]
            elif aqi <= 100:
                senior_risk = "Moderate Caution"
                senior_summary = "Seniors with pre-existing coronary artery disease or hypertension should pace themselves."
                senior_points = [
                    "Pace walking tours with scheduled seated rests.",
                    "Keep regular prescription medications accessible in daypack.",
                    "Limit uphill hikes during midday heat or still air periods."
                ]
            elif aqi <= 200:
                senior_risk = "High Vulnerability"
                senior_summary = "Fine particulate pollution can trigger angina, heart rate variations, and COPD bronchospasms in older adults."
                senior_points = [
                    "Avoid strenuous walking tours; utilize taxi or transit services.",
                    "Schedule outdoor garden sightseeing before 11:00 AM before photochemical pollutants peak.",
                    "Wear an N95 mask when traversing urban transit hubs."
                ]
            else:
                senior_risk = "Critical / Severe"
                senior_summary = "Severe health advisory for older adults. Substantial risk of cardiovascular and pulmonary aggravation."
                senior_points = [
                    "Strictly stay indoors in rooms with verified air conditioning or HEPA purifiers.",
                    "Keep emergency medications and contacts directly at hand.",
                    "Consider re-routing or postponing open-air excursions."
                ]
            advice_list.append(AgeGroupGuidance(
                group_name="Senior Citizens (65+ Years)",
                risk_level=senior_risk,
                vulnerability_summary=senior_summary,
                actionable_precautions=senior_points
            ))

        # Respiratory sensitivities advice
        if req.has_respiratory_sensitivities:
            advice_list.append(AgeGroupGuidance(
                group_name="Respiratory & Allergy Sensitivities (Asthma / COPD)",
                risk_level="High Concern" if aqi > 100 else "Moderate Vigilance",
                vulnerability_summary="Hyper-reactive airways react strongly to ozone, nitrogen dioxide, and microscopic PM2.5 soot.",
                actionable_precautions=[
                    "Carry rapid-acting bronchodilator (albuterol/salbutamol) in carry-on bag at all times.",
                    "Check real-time AQI on this dashboard before leaving your hotel each morning.",
                    "Avoid hotel rooms that allow smoking or have damp carpeting.",
                    "Rinse nasal passages with sterile saline spray after returning from outdoor urban walks."
                ]
            ))

        # 5. Outdoor activity planning
        if aqi <= 50:
            suitability = "Highly Favorable – All Outdoor Activities Encouraged"
            best_hours = ["Morning (7:00 AM - 11:00 AM)", "Afternoon (1:00 PM - 5:00 PM)", "Evening (6:00 PM - 9:00 PM)"]
            caution_hours = ["None identified"]
            suggested = ["National park visits", "Outdoor family picnics", "Bicycle tours", "Architectural walking tours"]
            curtail = ["None"]
        elif aqi <= 100:
            suitability = "Favorable with Normal Health Precautions"
            best_hours = ["Early Morning (6:30 AM - 9:30 AM)", "Late Afternoon (4:00 PM - 7:00 PM)"]
            caution_hours = ["Midday heat peak (12:00 PM - 3:00 PM) if ozone is elevated"]
            suggested = ["City walking tours", "Museum courtyard visits", "Outdoor dining"]
            curtail = ["Exhaustive marathons or multi-hour cycling along heavy vehicle routes"]
        elif aqi <= 200:
            suitability = "Limited Suitability – Short Outdoor Windows Recommended"
            best_hours = ["Early Morning (6:00 AM - 8:30 AM) when wind dispersion is active"]
            caution_hours = ["Evening rush hour (5:00 PM - 8:30 PM)", "Afternoon peak sunlight (1:00 PM - 4:00 PM)"]
            suggested = ["Indoor museums, galleries, aquariums", "Short 30-minute park strolls"]
            curtail = ["Outdoor sports tournaments", "Prolonged open-top bus tours", "Campfires / barbecue smoke"]
        else:
            suitability = "Unsuitable for Prolonged Outdoor Exposure – High Smog Hazard"
            best_hours = ["Short essential transit only"]
            caution_hours = ["All daylight and evening hours"]
            suggested = ["Indoor cultural landmarks", "Covered shopping arcades", "Enclosed botanical conservatories"]
            curtail = ["All playgrounds, outdoor athletics, open-air festivals, and jogging"]

        outdoor_plan = OutdoorActivityPlan(
            suitability=suitability,
            best_hours=best_hours,
            caution_hours=caution_hours,
            suggested_activities=suggested,
            activities_to_curtail=curtail
        )

        # 6. Packing checklist
        packing: List[str] = ["Comfortable weather-appropriate clothing", "Sunscreen & reusable water bottles"]
        if aqi > 50:
            packing.append("Saline nasal mist & lubricating eye drops")
        if aqi > 100 or req.has_children or req.has_seniors:
            packing.append("Certified N95 / KN95 protective particulate masks (adult and pediatric sizes)")
            packing.append("Travel-sized portable HEPA air purifier for hotel rooms")
        if req.has_respiratory_sensitivities:
            packing.append("Rescue inhalers with valid prescriptions and travel doctor note")
            packing.append("Antihistamines for outdoor particulate allergy flare-ups")

        # 7. Origin comparison text
        origin_text = None
        if origin_res:
            orig_aqi = origin_res.aqi
            diff = aqi - orig_aqi
            if diff > 30:
                origin_text = (
                    f"⚠️ Environmental Contrast: Your destination ({dest_city_name}, AQI {aqi}) is significantly "
                    f"more polluted than your departure point ({origin_res.city}, AQI {orig_aqi}). Expect noticeable "
                    f"atmospheric haze and plan extra indoor breaks."
                )
            elif diff < -30:
                origin_text = (
                    f"🌿 Fresher Air Ahead: Your destination ({dest_city_name}, AQI {aqi}) enjoys significantly cleaner "
                    f"air than your departure point ({origin_res.city}, AQI {orig_aqi}). Great conditions for family revitalization!"
                )
            else:
                origin_text = (
                    f"⚖️ Similar Environmental Baseline: Air quality in {dest_city_name} (AQI {aqi}) is comparable to "
                    f"{origin_res.city} (AQI {orig_aqi}). Follow your usual daily precautions."
                )

        return TravelSafetyReportResponse(
            destination_city=dest_city_name,
            destination_country=dest_country,
            latitude=dest_lat,
            longitude=dest_lon,
            travel_month=req.travel_month,
            trip_duration_days=req.trip_duration_days,
            current_aqi=aqi,
            aqi_category=cat_name,
            badge_class=badge_cls,
            pm25=pm25,
            pm10=pm10,
            temperature=weather_res.temp if weather_res else None,
            weather_condition=weather_res.condition_title if weather_res else None,
            wind_speed=weather_res.wind_speed if weather_res else None,
            age_group_advice=advice_list,
            outdoor_plan=outdoor_plan,
            packing_checklist=packing,
            origin_comparison=origin_text,
            is_live_data=not aqi_res.is_demo,
            generated_at=datetime.now(timezone.utc).isoformat()
        )
