import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
from fastapi.testclient import TestClient
from app.main import app
from app.core.security import create_access_token

def run_integration_tests():
    client = TestClient(app)
    # user_id 2 is shoegaze_queen
    # user_id 8 is ambient_drifter
    token_user2 = create_access_token(data={"sub": "2"})
    headers_shoegaze = {"Authorization": f"Bearer {token_user2}"}
    token_user8 = create_access_token(data={"sub": "8"})
    headers_ambient = {"Authorization": f"Bearer {token_user8}"}

    # Test 1: Match shoegaze_queen with ambient_drifter
    r = client.get("/curation/match/ambient_drifter", headers=headers_shoegaze)
    print("Match ambient_drifter status:", r.status_code)
    assert r.status_code == 200, f"Match failed: {r.text}"
    match_data = r.json()
    print(f"Match: {match_data.get('match_percentage')}% | Vibe: {match_data.get('shared_vibe')}")
    print(f"Shared tags: {match_data.get('shared_tags')}")
    print(f"Gems to discover: {match_data.get('discover_from_them')}")
    assert match_data["match_percentage"] > 40
    assert "shoegaze" in match_data["shared_tags"] or "ambient" in match_data["shared_tags"] or "dreampop" in match_data["shared_tags"]
    assert len(match_data.get("discover_from_them", [])) > 0

    # Test 2: Soulmates for shoegaze_queen
    r = client.get("/curation/soulmates", headers=headers_shoegaze)
    print("Soulmates status:", r.status_code)
    assert r.status_code == 200
    soulmates = r.json()
    print(f"Found {len(soulmates)} taste soulmates")
    assert len(soulmates) > 0
    top_twin = soulmates[0]
    print(f"Top twin: @{top_twin['username']} ({top_twin['match_percentage']}% match)")

    # Test 3: Recommendation modes & moods
    r = client.get("/curation/recommendations?discovery_mode=curated&mood=dreamy", headers=headers_shoegaze)
    print("Recommendations (curated + dreamy) status:", r.status_code)
    assert r.status_code == 200
    recs = r.json().get("recommendations", [])
    print(f"Returned {len(recs)} tracks in curated mode")
    assert len(recs) > 0

    # Test 4: Drop Track from shoegaze_queen to ambient_drifter (id 8)
    drop_payload = {
        "receiver_id": 8,
        "track_name": "Alison",
        "artist_name": "Slowdive",
        "preview_url": "https://cdns-preview-c.dzcdn.net/stream/c-test.mp3",
        "album_art": "https://e-cdns-images.dzcdn.net/images/cover/test.jpg",
        "message": "Listen to this lush guitar wall!"
    }
    r = client.post("/curation/drop-track", json=drop_payload, headers=headers_shoegaze)
    print("Drop track status:", r.status_code)
    assert r.status_code == 200
    drop_res = r.json()
    assert drop_res.get("id") is not None
    assert drop_res.get("track_name") == "Alison"
    assert drop_res.get("sender_username") == "shoegaze_queen"

    # Test 5: Inbox for ambient_drifter
    r = client.get("/curation/drops/inbox", headers=headers_ambient)
    print("Inbox status:", r.status_code)
    assert r.status_code == 200
    inbox = r.json()
    print(f"ambient_drifter inbox has {len(inbox)} drops")
    assert len(inbox) > 0
    latest_drop_id = inbox[0]["id"]
    assert inbox[0]["track_name"] == "Alison"
    assert inbox[0]["sender_username"] == "shoegaze_queen"

    # Test 6: Mark Read
    r = client.post(f"/curation/drops/{latest_drop_id}/mark-read", headers=headers_ambient)
    print("Mark read status:", r.status_code)
    assert r.status_code == 200
    assert r.json().get("status") == "ok"

    # Test 7: Blend Mixtape
    blend_payload = {
        "target_username": "ambient_drifter",
        "save": False,
        "length": 15
    }
    r = client.post("/curation/blend", json=blend_payload, headers=headers_shoegaze)
    print("Blend mixtape status:", r.status_code)
    assert r.status_code == 200
    blend = r.json()
    print(f"Generated mixtape: '{blend.get('name')}' with {len(blend.get('tracks', []))} tracks")
    assert len(blend.get("tracks", [])) > 0

    # Test 8: Notifications for ambient_drifter
    r = client.get("/notifications", headers=headers_ambient)
    print("Notifications status:", r.status_code)
    assert r.status_code == 200
    notifs = r.json()
    track_drops = [n for n in notifs if n.get("type") == "track_drop"]
    print(f"Found {len(track_drops)} track drop notifications for ambient_drifter")
    assert len(track_drops) > 0
    first_drop_notif = track_drops[0]
    assert first_drop_notif["track_name"] == "Alison"
    assert first_drop_notif["sender_username"] == "shoegaze_queen"

    print("\n==============================================")
    print(">>> ALL 8 INTEGRATION TESTS PASSED CLEANLY! <<<")
    print("==============================================")

if __name__ == "__main__":
    run_integration_tests()
