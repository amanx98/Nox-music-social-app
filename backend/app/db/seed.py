import sys
import json
from datetime import datetime, timedelta
from sqlmodel import Session, select
from app.db.session import engine
from app.core.security import hash_password
from app.models.user import User
from app.models.tag import Tag
from app.models.thread import Thread
from app.models.post import Post
from app.models.social import ThreadLike, ThreadRepost, UserFollow, Friendship
from app.models.taste_profile import TasteProfile
from app.models.lastfm_profile import LastfmProfile

MOCK_USERS_DATA = [
    {
        "username": "miles_ahead",
        "email": "miles@nox.fm",
        "bio": "Jazz fusion archivist & Blue Note vinyl collector. Tube amp purist. Listening to Miles, Coltrane, and Herbie.",
        "avatar_url": "/assets/avatars/miles_ahead.jpg",
        "banner_url": "/assets/editorial/topster-nine.svg",
    },
    {
        "username": "shoegaze_queen",
        "email": "astra@nox.fm",
        "bio": "Reverb tails, dreampop tapes, & 90s Slowdive bootlegs. Fender Jaguar plugged into three delay pedals.",
        "avatar_url": "/assets/avatars/shoegaze_queen.jpg",
        "banner_url": "/assets/editorial/gig-flyer.svg",
    },
    {
        "username": "crate_digger_99",
        "email": "theo@nox.fm",
        "bio": "Sampling dusty 45s, 80s Japanese City Pop, and obscure funk breaks. Always at the local record shop.",
        "avatar_url": "/assets/avatars/crate_digger_99.jpg",
        "banner_url": "/assets/editorial/vinyl-desk.svg",
    },
    {
        "username": "modular_synth",
        "email": "kaelen@nox.fm",
        "bio": "Eurorack walls, patch cables, and generative ambient frequencies. Buchla & Moog experimentalist.",
        "avatar_url": "/assets/avatars/modular_synth.jpg",
        "banner_url": "/assets/editorial/editorial-portrait.svg",
    },
    {
        "username": "dub_techno_echo",
        "email": "soren@nox.fm",
        "bio": "Basic Channel disciple. Chain-smoking tape delays, chord stabs, and 4 AM underground Berlin soundscapes.",
        "avatar_url": "/assets/avatars/dub_techno_echo.jpg",
        "banner_url": "/assets/editorial/gig-flyer.svg",
    },
    {
        "username": "post_punk_pete",
        "email": "pete@nox.fm",
        "bio": "Chorus basslines, cold wave drum machines, and monochrome record sleeves. Joy Division, The Cure, Molchat Doma.",
        "avatar_url": "/assets/avatars/post_punk_pete.jpg",
        "banner_url": "/assets/editorial/industrial.svg",
    },
    {
        "username": "audiophile_dan",
        "email": "dan@nox.fm",
        "bio": "Lossless FLAC only. Sennheiser HD800S & R2R DACs. Let's debate room acoustic treatment and mastering dynamics.",
        "avatar_url": "/assets/avatars/audiophile_dan.jpg",
        "banner_url": "/assets/editorial/topster-nine.svg",
    },
    {
        "username": "ambient_drifter",
        "email": "lyra@nox.fm",
        "bio": "Eno disciple. Field recordings of midnight rain, cassette tape loops, and minimal piano meditations.",
        "avatar_url": "/assets/avatars/ambient_drifter.jpg",
        "banner_url": "/assets/editorial/lofi-tape.svg",
    },
    {
        "username": "amanx98",
        "email": "amanx98@nox.fm",
        "bio": "Crate digger, vinyl archivist & audiophile curator on Nox.",
        "avatar_url": "/assets/avatars/amanx98.jpg",
        "banner_url": "/assets/editorial/vinyl-desk.svg",
    },
]

MOCK_TAGS_DATA = [
    {"name": "Jazz", "type": "genre"},
    {"name": "Shoegaze", "type": "genre"},
    {"name": "Ambient", "type": "genre"},
    {"name": "Dub Techno", "type": "genre"},
    {"name": "Post-Punk", "type": "genre"},
    {"name": "City Pop", "type": "genre"},
    {"name": "Vinyl Setup", "type": "topic"},
    {"name": "Crate Digging", "type": "topic"},
]

MOCK_TASTE_PROFILES = {
    "shoegaze_queen": {
        "top_artists": ["Slowdive", "My Bloody Valentine", "Cocteau Twins", "Ride", "Lush", "Chapterhouse", "Drop Nineteens", "Alvvays"],
        "top_genres": ["shoegaze", "dreampop", "ethereal", "noise pop", "alternative rock"],
        "taste_vector": {
            "shoegaze": 98.0, "dreampop": 94.0, "ethereal": 85.0, "noise pop": 72.0,
            "ambient": 60.0, "post-punk": 55.0, "indie pop": 50.0, "reverb": 48.0, "fuzz": 45.0, "4ad": 40.0
        },
        "seed_tracks": [
            {"name": "When the Sun Hits", "artist": "Slowdive", "preview_url": "https://cdns-preview-d.dzcdn.net/stream/c-d9c9b14b13a7be177b960965bc2f10b7-4.mp3"},
            {"name": "Only Shallow", "artist": "My Bloody Valentine", "preview_url": "https://cdns-preview-d.dzcdn.net/stream/c-d2c6c062c3f8f170ef5fcf423c89be65-4.mp3"},
            {"name": "Cherry-coloured Funk", "artist": "Cocteau Twins", "preview_url": "https://cdns-preview-8.dzcdn.net/stream/c-850f22f7b8dcbb3ce2c41cce54497a73-6.mp3"},
        ],
    },
    "ambient_drifter": {
        "top_artists": ["Brian Eno", "Harold Budd", "Stars of the Lid", "Tim Hecker", "William Basinski", "Grouper", "Hammock", "Aphex Twin"],
        "top_genres": ["ambient", "drone", "modern classical", "field recordings", "tape music"],
        "taste_vector": {
            "ambient": 99.0, "drone": 90.0, "modern classical": 80.0, "tape music": 75.0,
            "field recordings": 70.0, "minimal": 68.0, "ethereal": 65.0, "dreampop": 55.0, "shoegaze": 52.0, "lo-fi": 45.0
        },
        "seed_tracks": [
            {"name": "1/1", "artist": "Brian Eno", "preview_url": "https://cdns-preview-a.dzcdn.net/stream/c-a567635673ecde534c034b791dc089d8-6.mp3"},
            {"name": "The Plateaux of Mirror", "artist": "Harold Budd", "preview_url": "https://cdns-preview-b.dzcdn.net/stream/c-b715693006eb28114fdbfa45eb4516ff-4.mp3"},
            {"name": "A Meaningful Moment", "artist": "Stars of the Lid", "preview_url": "https://cdns-preview-f.dzcdn.net/stream/c-f23605a60e0a514a6ba4ba972e259e86-4.mp3"},
        ],
    },
    "miles_ahead": {
        "top_artists": ["Miles Davis", "John Coltrane", "Herbie Hancock", "Wayne Shorter", "Bill Evans", "Thelonious Monk", "Charles Mingus", "Sun Ra"],
        "top_genres": ["jazz", "modal jazz", "hard bop", "jazz fusion", "post-bop"],
        "taste_vector": {
            "jazz": 100.0, "modal jazz": 92.0, "hard bop": 88.0, "jazz fusion": 82.0,
            "post-bop": 78.0, "cool jazz": 75.0, "bebop": 70.0, "vinyl": 50.0, "blue note": 48.0, "funk": 40.0
        },
        "seed_tracks": [
            {"name": "So What", "artist": "Miles Davis", "preview_url": "https://cdns-preview-6.dzcdn.net/stream/c-6e27fa6a83a647038e9dc9d3119f9453-6.mp3"},
            {"name": "Cantaloupe Island", "artist": "Herbie Hancock", "preview_url": "https://cdns-preview-1.dzcdn.net/stream/c-129a2894b62dbce254c49df5ef6022e3-4.mp3"},
            {"name": "Acknowledgement", "artist": "John Coltrane", "preview_url": "https://cdns-preview-5.dzcdn.net/stream/c-5f80b9f1a26d7f022aa3b0544f8eaef1-4.mp3"},
        ],
    },
    "dub_techno_echo": {
        "top_artists": ["Basic Channel", "DeepChord", "Rhythm & Sound", "Monolake", "Echospace", "Gas", "Maurizio", "Rod Modell"],
        "top_genres": ["dub techno", "minimal techno", "ambient techno", "electronic", "deep techno"],
        "taste_vector": {
            "dub techno": 100.0, "minimal techno": 90.0, "ambient techno": 88.0, "electronic": 75.0,
            "techno": 70.0, "deep techno": 68.0, "ambient": 65.0, "drone": 55.0, "berlin": 50.0, "tape delay": 45.0
        },
        "seed_tracks": [
            {"name": "Mango Drive", "artist": "Rhythm & Sound", "preview_url": "https://cdns-preview-3.dzcdn.net/stream/c-3f48a867df3c9cb5b1eb12440938b812-4.mp3"},
            {"name": "Phylyps Trak", "artist": "Basic Channel", "preview_url": "https://cdns-preview-0.dzcdn.net/stream/c-0e2bb2582845c48b261aa9f2b1b3ae10-4.mp3"},
            {"name": "Zauberberg 1", "artist": "Gas", "preview_url": "https://cdns-preview-2.dzcdn.net/stream/c-2d3eb0f934ea275d2e26db4f0f6c2f3d-4.mp3"},
        ],
    },
    "crate_digger_99": {
        "top_artists": ["Tatsuro Yamashita", "Piper", "Minako Yoshida", "Casiopea", "Haruomi Hosono", "Masayoshi Takanaka", "Taeko Onuki", "Miki Matsubara"],
        "top_genres": ["city pop", "japanese funk", "jazz fusion", "boogie", "aor"],
        "taste_vector": {
            "city pop": 98.0, "japanese funk": 92.0, "jazz fusion": 85.0, "boogie": 78.0,
            "aor": 75.0, "funk": 70.0, "groove": 65.0, "disco": 60.0, "jazz": 55.0, "vinyl": 50.0
        },
        "seed_tracks": [
            {"name": "Summer Breeze", "artist": "Piper", "preview_url": "https://cdns-preview-c.dzcdn.net/stream/c-c82098d5c41cae6b6d2dfd8ec094c9ff-4.mp3"},
            {"name": "Sparkle", "artist": "Tatsuro Yamashita", "preview_url": "https://cdns-preview-7.dzcdn.net/stream/c-7db8b7baec98cbb1f78df24d352c6f10-4.mp3"},
            {"name": "Midnight Driver", "artist": "Minako Yoshida", "preview_url": "https://cdns-preview-e.dzcdn.net/stream/c-e58fbe54c5520845a7a72d385150db90-4.mp3"},
        ],
    },
    "post_punk_pete": {
        "top_artists": ["Joy Division", "The Cure", "Molchat Doma", "New Order", "Bauhaus", "Siouxsie and the Banshees", "The Sound", "Interpol"],
        "top_genres": ["post-punk", "cold wave", "darkwave", "gothic rock", "new wave"],
        "taste_vector": {
            "post-punk": 100.0, "cold wave": 92.0, "darkwave": 86.0, "gothic rock": 80.0,
            "new wave": 76.0, "shoegaze": 60.0, "synthpop": 58.0, "alternative": 52.0, "bassline": 45.0, "80s": 40.0
        },
        "seed_tracks": [
            {"name": "Disorder", "artist": "Joy Division", "preview_url": "https://cdns-preview-2.dzcdn.net/stream/c-2bb6da4171ec50fa763c3d526703ea3d-4.mp3"},
            {"name": "A Forest", "artist": "The Cure", "preview_url": "https://cdns-preview-8.dzcdn.net/stream/c-8a2bf6cb86230f06536345638cbe2290-4.mp3"},
            {"name": "Sudno", "artist": "Molchat Doma", "preview_url": "https://cdns-preview-f.dzcdn.net/stream/c-fc565f42a983b6f8490a1f0578832a26-4.mp3"},
        ],
    },
    "modular_synth": {
        "top_artists": ["Suzanne Ciani", "Mort Garson", "Caterina Barbieri", "Klaus Schulze", "Tangerine Dream", "Oneohtrix Point Never", "Alessandro Cortini"],
        "top_genres": ["modular synth", "ambient", "electronic", "generative", "berlin school"],
        "taste_vector": {
            "modular synth": 96.0, "electronic": 92.0, "ambient": 88.0, "generative": 82.0,
            "berlin school": 78.0, "synthesizer": 75.0, "drone": 65.0, "experimental": 60.0, "minimal": 55.0, "eurorack": 50.0
        },
        "seed_tracks": [
            {"name": "Fantasies for Suzanne", "artist": "Suzanne Ciani", "preview_url": "https://cdns-preview-1.dzcdn.net/stream/c-12dbf378a5e01b3eb594cb02a0a22a7f-4.mp3"},
            {"name": "Plantasia", "artist": "Mort Garson", "preview_url": "https://cdns-preview-6.dzcdn.net/stream/c-6e27fa6a83a647038e9dc9d3119f9453-6.mp3"},
            {"name": "Fantas", "artist": "Caterina Barbieri", "preview_url": "https://cdns-preview-9.dzcdn.net/stream/c-97fbe2fc596db35fc7641c888d363711-4.mp3"},
        ],
    },
    "audiophile_dan": {
        "top_artists": ["Steely Dan", "Pink Floyd", "Dire Straits", "Donald Fagen", "Fleetwood Mac", "Supertramp", "Roxy Music", "The Alan Parsons Project"],
        "top_genres": ["audiophile", "classic rock", "progressive rock", "yacht rock", "art rock"],
        "taste_vector": {
            "audiophile": 98.0, "classic rock": 90.0, "progressive rock": 85.0, "yacht rock": 80.0,
            "art rock": 75.0, "high fidelity": 70.0, "mastering": 65.0, "jazz fusion": 55.0, "vinyl": 52.0, "70s": 50.0
        },
        "seed_tracks": [
            {"name": "Aja", "artist": "Steely Dan", "preview_url": "https://cdns-preview-b.dzcdn.net/stream/c-b4dbb6ca689ca5ce0e0ea6cbce36bce5-4.mp3"},
            {"name": "Time", "artist": "Pink Floyd", "preview_url": "https://cdns-preview-4.dzcdn.net/stream/c-429d3fbc173b228fbbcc054817a544d6-4.mp3"},
            {"name": "Telegraph Road", "artist": "Dire Straits", "preview_url": "https://cdns-preview-9.dzcdn.net/stream/c-914eaae902183e8ba248d1c6861d8ef3-4.mp3"},
        ],
    },
    "amanx98": {
        "top_artists": ["Slowdive", "Brian Eno", "Tatsuro Yamashita", "Basic Channel", "Miles Davis", "My Bloody Valentine", "Joy Division"],
        "top_genres": ["shoegaze", "ambient", "city pop", "dub techno", "jazz"],
        "taste_vector": {
            "shoegaze": 92.0, "ambient": 88.0, "city pop": 80.0, "dub techno": 78.0,
            "jazz": 72.0, "dreampop": 70.0, "vinyl": 65.0, "post-punk": 60.0, "electronic": 55.0, "crate digging": 50.0
        },
        "seed_tracks": [
            {"name": "When the Sun Hits", "artist": "Slowdive", "preview_url": "https://cdns-preview-d.dzcdn.net/stream/c-d9c9b14b13a7be177b960965bc2f10b7-4.mp3"},
            {"name": "1/1", "artist": "Brian Eno", "preview_url": "https://cdns-preview-a.dzcdn.net/stream/c-a567635673ecde534c034b791dc089d8-6.mp3"},
            {"name": "Sparkle", "artist": "Tatsuro Yamashita", "preview_url": "https://cdns-preview-7.dzcdn.net/stream/c-7db8b7baec98cbb1f78df24d352c6f10-4.mp3"},
        ],
    },
}

def _backfill_taste_profiles(session: Session):
    for u_name, t_data in MOCK_TASTE_PROFILES.items():
        u = session.exec(select(User).where(User.username == u_name)).first()
        if not u:
            continue
        existing_lfm = session.exec(select(LastfmProfile).where(LastfmProfile.user_id == u.id)).first()
        if not existing_lfm:
            session.add(LastfmProfile(
                user_id=u.id,
                lastfm_username=u_name,
                session_key=f"mock_session_key_{u_name}",
            ))
        existing_tp = session.exec(select(TasteProfile).where(TasteProfile.user_id == u.id)).first()
        if not existing_tp:
            session.add(TasteProfile(
                user_id=u.id,
                taste_vector=json.dumps(t_data["taste_vector"]),
                top_genres=json.dumps(t_data["top_genres"]),
                top_artists=json.dumps(t_data["top_artists"]),
                seed_tracks=json.dumps(t_data.get("seed_tracks", [])),
                cached_recommendations=json.dumps(t_data.get("seed_tracks", [])),
                updated_at=datetime.utcnow(),
            ))
        elif not existing_tp.taste_vector or existing_tp.taste_vector == "{}":
            existing_tp.taste_vector = json.dumps(t_data["taste_vector"])
            existing_tp.top_genres = json.dumps(t_data["top_genres"])
            existing_tp.top_artists = json.dumps(t_data["top_artists"])
            existing_tp.seed_tracks = json.dumps(t_data.get("seed_tracks", []))
            session.add(existing_tp)
    session.commit()

def seed_database(session: Session, force: bool = False):
    existing_users = session.exec(select(User)).all()
    if existing_users and not force:
        _backfill_taste_profiles(session)
        print(f"[Seed] Database already has {len(existing_users)} users. Taste profiles verified and backfilled.")
        return

    print("[Seed] Seeding mock tastemaker users, tags, threads, comments, follows, and friendships...")

    # 1. Create or fetch tags
    tag_map = {}
    for t_data in MOCK_TAGS_DATA:
        existing_tag = session.exec(select(Tag).where(Tag.name == t_data["name"])).first()
        if not existing_tag:
            new_tag = Tag(name=t_data["name"], type=t_data["type"])
            session.add(new_tag)
            session.commit()
            session.refresh(new_tag)
            tag_map[t_data["name"]] = new_tag
        else:
            tag_map[t_data["name"]] = existing_tag

    # 2. Create mock users
    user_map = {}
    base_password_hash = hash_password("password123")

    for u_data in MOCK_USERS_DATA:
        existing = session.exec(select(User).where(User.username == u_data["username"])).first()
        if not existing:
            user = User(
                username=u_data["username"],
                email=u_data["email"],
                password_hash=base_password_hash,
                bio=u_data["bio"],
                avatar_url=u_data["avatar_url"],
                banner_url=u_data["banner_url"],
                created_at=datetime.utcnow() - timedelta(days=30),
            )
            session.add(user)
            session.commit()
            session.refresh(user)
            user_map[u_data["username"]] = user
        else:
            user_map[u_data["username"]] = existing

    # 3. Create rich discussion threads
    threads_data = [
        {
            "author": "miles_ahead",
            "tag": "Jazz",
            "title": "Why the 1959 Miles Davis 'Kind of Blue' mono pressing still hits differently",
            "body": "[Discussion] Track Reference: Miles Davis - So What\n\nThere is something magical about the room acoustics captured on Columbia 30th Street Studio. The tape saturation on Paul Chambers' opening bassline is so round and warm in mono compared to the wide stereo pan. What is your go-to pressing?",
            "image_url": "/assets/editorial/vinyl-desk.svg",
            "media_type": "image",
            "created_offset_hours": 72,
            "replies": [
                {
                    "author": "audiophile_dan",
                    "body": "Completely agree on the mono mix. The Kevin Gray remaster cut directly from the original mono master tapes gives Bill Evans' piano so much natural decay without any artificial stereo splay.",
                    "created_offset_hours": 70,
                },
                {
                    "author": "crate_digger_99",
                    "body": "Found a 1970s Japanese CBS/Sony pressing last month in Shibuya for 2,000 yen. The vinyl compound is dead quiet. You can hear Miles stepping back from the mic between trumpet phrases.",
                    "created_offset_hours": 68,
                },
                {
                    "author": "miles_ahead",
                    "body": "That Japanese CBS pressing is legendary! Hold onto that one Theo, the quiet noise floor makes all the difference in dynamic range.",
                    "created_offset_hours": 65,
                },
            ],
        },
        {
            "author": "shoegaze_queen",
            "tag": "Shoegaze",
            "title": "Building the ultimate wall of sound: pedal chain order debate",
            "body": "[Gear] Track Reference: Slowdive - When the Sun Hits\n\nDo you run your reverse reverb BEFORE your fuzz, or fuzz into stereo reverb? I feel like running a Roland Space Echo into a vintage Big Muff gives that glorious melting texture where notes dissolve into vapor.",
            "image_url": "/assets/editorial/gig-flyer.svg",
            "media_type": "image",
            "created_offset_hours": 50,
            "replies": [
                {
                    "author": "post_punk_pete",
                    "body": "Always Reverb -> Fuzz -> Modulation for that pure Kevin Shields wash. If you put fuzz first, the distortion clamps down on the dynamics too tightly.",
                    "created_offset_hours": 48,
                },
                {
                    "author": "modular_synth",
                    "body": "Try adding a subtle analog pitch vibrato right between the reverb and fuzz! It gives that slight tape-warping flutter that makes dreampop chords sound so nostalgic.",
                    "created_offset_hours": 45,
                },
                {
                    "author": "shoegaze_queen",
                    "body": "Just tried the pitch vibrato trick with my Boss VB-2w — mind completely blown. Instant 1993 4AD Records vibes!",
                    "created_offset_hours": 40,
                },
            ],
        },
        {
            "author": "crate_digger_99",
            "tag": "City Pop",
            "title": "Hidden gems in 1980s Japanese City Pop beyond Tatsuro Yamashita",
            "body": "[Crate Digs] Track Reference: Piper - Summer Breeze\n\nEveryone knows 'For You' and Miki Matsubara, but Piper's 1983 LP 'Gentle Breeze' and Minako Yoshida's 'Monochrome' are masterclasses in boogie basslines and precision studio production. What obscure cuts are in your rotation?",
            "image_url": "/assets/editorial/lofi-tape.svg",
            "media_type": "image",
            "created_offset_hours": 36,
            "replies": [
                {
                    "author": "miles_ahead",
                    "body": "Minako Yoshida's horn arrangements are on par with Quincy Jones. The drum grooves on 'Midnight Driver' are ridiculously tight.",
                    "created_offset_hours": 34,
                },
                {
                    "author": "dub_techno_echo",
                    "body": "The synth programming on those records using early Prophet-5s and Roland Jupiter-8s laid the foundation for modern electronic music.",
                    "created_offset_hours": 30,
                },
            ],
        },
        {
            "author": "ambient_drifter",
            "tag": "Ambient",
            "title": "Tape loops, 4-track cassette recorders, and the beauty of analog hiss",
            "body": "[Field Notes] Track Reference: Brian Eno - 1/1\n\nRecorded rainfall hitting my windowsill at 3 AM onto an old Tascam Portastudio, then slowed it down by 50%. The tape hiss acts like a warm blanket over the acoustic piano chords.",
            "image_url": "/assets/editorial/ambient.svg",
            "media_type": "image",
            "created_offset_hours": 24,
            "replies": [
                {
                    "author": "modular_synth",
                    "body": "Nothing in software comes close to actual tape saturation and wow & flutter when you physically press your finger against the tape reel.",
                    "created_offset_hours": 22,
                },
                {
                    "author": "shoegaze_queen",
                    "body": "Please tell me you are releasing an EP of these field recordings! I need this in my bedtime listening rotation.",
                    "created_offset_hours": 18,
                },
                {
                    "author": "ambient_drifter",
                    "body": "Mastering 5 tracks this weekend Lyra! Will post a preview snippet here on Nox soon.",
                    "created_offset_hours": 15,
                },
            ],
        },
        {
            "author": "dub_techno_echo",
            "tag": "Dub Techno",
            "title": "The hypnotic architecture of Basic Channel and the Berlin minimal sound",
            "body": "[Vinyl Study] Track Reference: Rhythm & Sound - Mango Drive\n\nSub-bass that shakes your sternum, filtered white noise simulating sea foam, and infinite tape delay feedback. Moritz von Oswald and Mark Ernestus proved that repetition is a form of hypnosis.",
            "image_url": "/assets/editorial/industrial.svg",
            "media_type": "image",
            "created_offset_hours": 14,
            "replies": [
                {
                    "author": "post_punk_pete",
                    "body": "Deep, meditative, and uncompromising. Put this on in a dark room with good studio monitors and you lose all sense of time.",
                    "created_offset_hours": 12,
                },
                {
                    "author": "audiophile_dan",
                    "body": "Those 12-inch 45 RPM pressings have insane low-end headroom. Zero inner-groove distortion.",
                    "created_offset_hours": 10,
                },
            ],
        },
    ]

    for t_info in threads_data:
        author = user_map.get(t_info["author"])
        tag = tag_map.get(t_info["tag"])
        if not author or not tag:
            continue

        created_dt = datetime.utcnow() - timedelta(hours=t_info["created_offset_hours"])
        thread = Thread(
            user_id=author.id,
            tag_id=tag.id,
            title=t_info["title"],
            body=t_info["body"],
            image_url=t_info.get("image_url"),
            media_type=t_info.get("media_type"),
            created_at=created_dt,
        )
        session.add(thread)
        session.commit()
        session.refresh(thread)

        # Seed replies for this thread
        for rep in t_info.get("replies", []):
            rep_author = user_map.get(rep["author"])
            if not rep_author:
                continue
            rep_dt = datetime.utcnow() - timedelta(hours=rep["created_offset_hours"])
            post = Post(
                thread_id=thread.id,
                user_id=rep_author.id,
                body=rep["body"],
                created_at=rep_dt,
            )
            session.add(post)

        # Seed a few likes on the thread
        other_users = [u for u in user_map.values() if u.id != author.id]
        for like_user in other_users[:3]:
            like = ThreadLike(user_id=like_user.id, thread_id=thread.id)
            session.add(like)

        # Seed a repost
        if other_users:
            repost = ThreadRepost(user_id=other_users[0].id, thread_id=thread.id)
            session.add(repost)

        session.commit()

    # 4. Seed initial Follow relationships
    follow_pairs = [
        ("miles_ahead", "crate_digger_99"),
        ("miles_ahead", "audiophile_dan"),
        ("shoegaze_queen", "post_punk_pete"),
        ("shoegaze_queen", "ambient_drifter"),
        ("crate_digger_99", "miles_ahead"),
        ("crate_digger_99", "modular_synth"),
        ("modular_synth", "dub_techno_echo"),
        ("modular_synth", "ambient_drifter"),
        ("dub_techno_echo", "modular_synth"),
        ("dub_techno_echo", "post_punk_pete"),
        ("post_punk_pete", "shoegaze_queen"),
        ("audiophile_dan", "miles_ahead"),
        ("ambient_drifter", "shoegaze_queen"),
        ("ambient_drifter", "modular_synth"),
    ]

    for f_user, t_user in follow_pairs:
        u1 = user_map.get(f_user)
        u2 = user_map.get(t_user)
        if u1 and u2:
            existing_f = session.exec(
                select(UserFollow).where(
                    UserFollow.follower_id == u1.id,
                    UserFollow.following_id == u2.id,
                )
            ).first()
            if not existing_f:
                session.add(UserFollow(follower_id=u1.id, following_id=u2.id))

    session.commit()

    # 5. Seed initial Friendships (Mutual tastemaker circles)
    friend_pairs = [
        ("miles_ahead", "crate_digger_99", "accepted"),
        ("shoegaze_queen", "post_punk_pete", "accepted"),
        ("modular_synth", "ambient_drifter", "accepted"),
        ("dub_techno_echo", "modular_synth", "accepted"),
        ("audiophile_dan", "miles_ahead", "accepted"),
        # A pending friend request:
        ("crate_digger_99", "shoegaze_queen", "pending"),
    ]

    for u1_name, u2_name, status in friend_pairs:
        u1 = user_map.get(u1_name)
        u2 = user_map.get(u2_name)
        if u1 and u2:
            existing_fr = session.exec(
                select(Friendship).where(
                    Friendship.sender_id == u1.id,
                    Friendship.receiver_id == u2.id,
                )
            ).first()
            if not existing_fr:
                fr = Friendship(
                    sender_id=u1.id,
                    receiver_id=u2.id,
                    status=status,
                    created_at=datetime.utcnow() - timedelta(days=7),
                )
                session.add(fr)

    session.commit()

    # 6. Seed realistic Taste Profiles and LastfmProfiles for tastemaker personas
    for u_name, t_data in MOCK_TASTE_PROFILES.items():
        u = user_map.get(u_name)
        if not u:
            continue
        existing_lfm = session.exec(select(LastfmProfile).where(LastfmProfile.user_id == u.id)).first()
        if not existing_lfm:
            session.add(LastfmProfile(
                user_id=u.id,
                lastfm_username=u_name,
                session_key=f"mock_session_key_{u_name}",
            ))
        existing_tp = session.exec(select(TasteProfile).where(TasteProfile.user_id == u.id)).first()
        if not existing_tp:
            session.add(TasteProfile(
                user_id=u.id,
                taste_vector=json.dumps(t_data["taste_vector"]),
                top_genres=json.dumps(t_data["top_genres"]),
                top_artists=json.dumps(t_data["top_artists"]),
                seed_tracks=json.dumps(t_data.get("seed_tracks", [])),
                cached_recommendations=json.dumps(t_data.get("seed_tracks", [])),
                updated_at=datetime.utcnow(),
            ))
        else:
            existing_tp.taste_vector = json.dumps(t_data["taste_vector"])
            existing_tp.top_genres = json.dumps(t_data["top_genres"])
            existing_tp.top_artists = json.dumps(t_data["top_artists"])
            existing_tp.seed_tracks = json.dumps(t_data.get("seed_tracks", []))
            session.add(existing_tp)
    session.commit()

    print("[Seed] Seeding completed successfully!")

if __name__ == "__main__":
    from sqlmodel import SQLModel
    SQLModel.metadata.create_all(engine)
    with Session(engine) as db_session:
        seed_database(db_session, force=True)
