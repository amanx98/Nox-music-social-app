import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
from app.services.taste_engine import cosine_similarity, compute_taste_match

def test_identical_taste_vectors():
    vec = {"shoegaze": 100.0, "dreampop": 80.0, "ambient": 50.0}
    artists = ["Slowdive", "Cocteau Twins"]
    result = compute_taste_match(vec, vec, artists, artists)
    
    assert result["match_percentage"] == 100
    assert result["score"] == 1.0
    assert "Slowdive" in result["shared_artists"]
    assert "Cocteau Twins" in result["shared_artists"]
    assert len(result["discover_from_them"]) == 0

def test_orthogonal_taste_vectors():
    vec_a = {"shoegaze": 100.0, "dreampop": 80.0}
    vec_b = {"jazz": 100.0, "hard bop": 80.0}
    artists_a = ["Slowdive"]
    artists_b = ["Miles Davis"]
    
    result = compute_taste_match(vec_a, vec_b, artists_a, artists_b)
    assert result["match_percentage"] == 0
    assert result["score"] == 0.0
    assert len(result["shared_artists"]) == 0
    assert "Miles Davis" in result["discover_from_them"]

def test_overlapping_taste_vectors():
    vec_a = {"ambient": 90.0, "drone": 80.0, "shoegaze": 50.0}
    vec_b = {"shoegaze": 95.0, "dreampop": 90.0, "ambient": 60.0}
    artists_a = ["Brian Eno", "Harold Budd"]
    artists_b = ["Slowdive", "Brian Eno"]
    
    result = compute_taste_match(vec_a, vec_b, artists_a, artists_b)
    assert result["match_percentage"] > 40
    assert "Brian Eno" in result["shared_artists"]
    assert "ambient" in result["shared_tags"] or "shoegaze" in result["shared_tags"]
    assert "Slowdive" in result["discover_from_them"]

def test_empty_vectors():
    result = compute_taste_match({}, {}, [], [])
    assert result["match_percentage"] == 0
    assert result["shared_vibe"] == "Eclectic Uncharted Territory"

if __name__ == "__main__":
    test_identical_taste_vectors()
    test_orthogonal_taste_vectors()
    test_overlapping_taste_vectors()
    test_empty_vectors()
    print("All taste matching tests passed successfully!")
